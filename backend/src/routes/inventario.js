                                                                  // =========================
                                                                  // |  RUTAS DE INVENTARIO  |
                                                                  // =========================


                                //  Catálogo de insumos, existencias por sucursal y lotes, y movimientos que SÍ mueven el stock.
                                            //  Uso: app.use('/api/v1/inventario', inventarioRoutes); (en server.js)


const express                                                     = require('express');
const { autenticar }                                              = require('../middlewares/auth');
const { permitirRoles }                                           = require('../middlewares/roles');
const { auditar }                                                 = require('../middlewares/audit');
const { validar }                                                 = require('../middlewares/validate');
const { insumoSchema, editarInsumoSchema, movimientoSchema }      = require('../validators/inventario');
const pool                                                        = require('../db/pool');

const router = express.Router();
router.use(autenticar, auditar('inventario'));


                                                                    // =====================
                                                                    // |  ROLES Y FILTROS  |
                                                                    // =====================


                                         //  1.- VER → Administrador, Recepción y Director (el Director solo consulta).

                                       //  2.- MOVER → Administrador y Recepción registran entradas, salidas y traspasos.

                                          //  3.- El catálogo (crear o editar insumos) solo lo toca el Administrador.

const VER   = ['administrador', 'recepcion', 'director'];
const MOVER = ['administrador', 'recepcion'];
const HOY   = `(now() AT TIME ZONE 'America/Mexico_City')::date`;

const enteroONull = (n) => (Number.isInteger(Number(n)) && Number(n) > 0 ? Number(n) : null);


                                                                    // ====================
                                                                    // |  LISTAR INSUMOS  |
                                                                    // ====================


                            //  1.- GET /insumos?sucursal_id= → cada insumo con su existencia, la caducidad más próxima y su estado.

                                             //  2.- estado: agotado (0), bajo (igual o menos que el mínimo) u ok.

                                   //  3.- Sin sucursal_id suma todas las sucursales (el mínimo se compara contra el total).

router.get('/insumos', permitirRoles(...VER), async (req, res) => {
  const { rows } = await pool.query(
    `SELECT i.id, i.nombre, i.unidad_medida, i.stock_minimo,
            COALESCE(SUM(l.cantidad), 0)::int AS existencia,
            MIN(l.fecha_caducidad) FILTER (WHERE l.cantidad > 0) AS proxima_caducidad,
            CASE WHEN COALESCE(SUM(l.cantidad), 0) = 0 THEN 'agotado'
                 WHEN COALESCE(SUM(l.cantidad), 0) <= i.stock_minimo THEN 'bajo'
                 ELSE 'ok' END AS estado
       FROM insumos i
       LEFT JOIN lotes_insumo l ON l.insumo_id = i.id AND ($1::int IS NULL OR l.sucursal_id = $1)
      GROUP BY i.id
      ORDER BY i.nombre`,
    [enteroONull(req.query.sucursal_id)]
  );
  res.json(rows);
});


                                                                 // ===========================
                                                                 // |  CREAR Y EDITAR INSUMO  |
                                                                 // ===========================


                       //  1.- POST /insumos → nuevo insumo en el catálogo (empieza con existencia 0; el stock entra con un movimiento).

                           //  2.- PUT /insumos/:id → cambia nombre, unidad o stock mínimo. Solo se actualizan los campos que mandes.

router.post('/insumos', permitirRoles('administrador'), validar(insumoSchema), async (req, res) => {
  const { nombre, unidad_medida, stock_minimo } = req.body;
  const { rows } = await pool.query(
    'INSERT INTO insumos (nombre, unidad_medida, stock_minimo) VALUES ($1,$2,$3) RETURNING *',
    [nombre, unidad_medida || null, stock_minimo]
  );
  res.locals.registroId = rows[0].id;
  res.status(201).json(rows[0]);
});

router.put('/insumos/:id', permitirRoles('administrador'), validar(editarInsumoSchema), async (req, res) => {
  const campos = Object.keys(req.body);
  const sets = campos.map((c, i) => `${c} = $${i + 1}`).join(', ');
  const { rows } = await pool.query(
    `UPDATE insumos SET ${sets} WHERE id = $${campos.length + 1} RETURNING *`,
    [...campos.map((c) => req.body[c]), req.params.id]
  );
  if (!rows.length) return res.status(404).json({ error: 'Insumo no encontrado.' });
  res.json(rows[0]);
});


                                                                  // ========================
                                                                  // |  LOTES DE UN INSUMO  |
                                                                  // ========================


                              //  - GET /insumos/:id/lotes?sucursal_id= → lotes con existencia, del que caduca primero al último.

router.get('/insumos/:id/lotes', permitirRoles(...VER), async (req, res) => {
  const { rows } = await pool.query(
    `SELECT l.id, l.lote, l.cantidad, l.fecha_caducidad, s.nombre AS sucursal,
            (l.fecha_caducidad IS NOT NULL AND l.fecha_caducidad <= ${HOY} + 30) AS por_caducar
       FROM lotes_insumo l JOIN sucursales s ON s.id = l.sucursal_id
      WHERE l.insumo_id = $1 AND l.cantidad > 0 AND ($2::int IS NULL OR l.sucursal_id = $2)
      ORDER BY l.fecha_caducidad NULLS LAST, l.id`,
    [req.params.id, enteroONull(req.query.sucursal_id)]
  );
  res.json(rows);
});


                                                                      // =================
                                                                      // |  MOVER STOCK  |
                                                                      // =================


                                //  1.- meter() → suma al lote igual (mismo lote y caducidad) en esa sucursal, o crea uno nuevo.

                                  //  2.- sacar() → descuenta primero de lo que caduca antes (FEFO: first expired, first out).

                    //  3.- FOR UPDATE bloquea los lotes mientras se mueven, así dos salidas al mismo tiempo no dejan el stock en negativo.

                                       //  4.- Si no alcanza, sacar() regresa null y la ruta responde 409 sin mover nada.

async function meter(db, insumoId, sucursalId, { lote = null, fecha_caducidad = null, cantidad }) {
  const { rows } = await db.query(
    `UPDATE lotes_insumo SET cantidad = cantidad + $1
      WHERE id = (SELECT id FROM lotes_insumo
                   WHERE insumo_id = $2 AND sucursal_id = $3
                     AND lote IS NOT DISTINCT FROM $4 AND fecha_caducidad IS NOT DISTINCT FROM $5::date
                   ORDER BY id LIMIT 1 FOR UPDATE)
      RETURNING id`,
    [cantidad, insumoId, sucursalId, lote, fecha_caducidad]
  );
  if (!rows.length) {
    await db.query(
      'INSERT INTO lotes_insumo (insumo_id, sucursal_id, lote, cantidad, fecha_caducidad) VALUES ($1,$2,$3,$4,$5)',
      [insumoId, sucursalId, lote, cantidad, fecha_caducidad]
    );
  }
}

async function sacar(db, insumoId, sucursalId, cantidad) {
  const { rows } = await db.query(
    `SELECT id, lote, cantidad, fecha_caducidad FROM lotes_insumo
      WHERE insumo_id = $1 AND sucursal_id = $2 AND cantidad > 0
      ORDER BY fecha_caducidad NULLS LAST, id
      FOR UPDATE`,
    [insumoId, sucursalId]
  );
  const disponible = rows.reduce((t, l) => t + l.cantidad, 0);
  if (disponible < cantidad) return { faltan: true, disponible };

  const sacado = [];
  let falta = cantidad;
  for (const l of rows) {
    if (!falta) break;
    const toma = Math.min(falta, l.cantidad);
    await db.query('UPDATE lotes_insumo SET cantidad = cantidad - $1 WHERE id = $2', [toma, l.id]);
    sacado.push({ lote: l.lote, fecha_caducidad: l.fecha_caducidad, cantidad: toma });
    falta -= toma;
  }
  return { sacado };
}


                                                                 // ==========================
                                                                 // |  REGISTRAR MOVIMIENTO  |
                                                                 // ==========================


                                                     //  1.- POST /movimientos → Administrador y Recepción.

              //  2.- entrada → mete al destino.   salida → saca del origen.   traspaso → saca del origen y mete al destino con los MISMOS lotes.

                                 //  3.- Todo en una transacción: el movimiento y el cambio de stock se guardan juntos, o nada.

router.post('/movimientos', permitirRoles(...MOVER), validar(movimientoSchema), async (req, res) => {
  const { insumo_id, tipo, cantidad, lote, fecha_caducidad } = req.body;
  const origen  = tipo === 'entrada' ? null : req.body.sucursal_origen_id;
  const destino = tipo === 'salida'  ? null : req.body.sucursal_destino_id;

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    if (tipo === 'entrada') {
      await meter(client, insumo_id, destino, { lote: lote || null, fecha_caducidad: fecha_caducidad || null, cantidad });
    } else {
      const r = await sacar(client, insumo_id, origen, cantidad);
      if (r.faltan) {
        await client.query('ROLLBACK');
        return res.status(409).json({ error: `No alcanza: solo hay ${r.disponible} en esa sucursal.` });
      }
      if (tipo === 'traspaso') {
        for (const parte of r.sacado) await meter(client, insumo_id, destino, parte);
      }
    }

    const { rows } = await client.query(
      `INSERT INTO movimientos_inventario (insumo_id, sucursal_origen_id, sucursal_destino_id, tipo, cantidad, usuario_id)
       VALUES ($1,$2,$3,$4,$5,$6) RETURNING *`,
      [insumo_id, origen, destino, tipo, cantidad, req.usuario.id]
    );
    await client.query('COMMIT');
    res.locals.registroId = rows[0].id;
    res.status(201).json(rows[0]);
  } catch (err) {

                                      //  Algo falló: se deshace todo (ej. insumo que no existe → 400 por manejarErrores).

    await client.query('ROLLBACK').catch(() => {});
    throw err;
  } finally {
    client.release();
  }
});


                                                               // ==============================
                                                               // |  HISTORIAL DE MOVIMIENTOS  |
                                                               // ==============================


                      //  - GET /movimientos?sucursal_id=&limite=50 → últimos movimientos (de o hacia esa sucursal), con insumo y usuario.

router.get('/movimientos', permitirRoles(...VER), async (req, res) => {
  const limite = Math.min(enteroONull(req.query.limite) || 50, 200);
  const { rows } = await pool.query(
    `SELECT m.id, m.tipo, m.cantidad, m.fecha, i.nombre AS insumo, i.unidad_medida,
            so.nombre AS origen, sd.nombre AS destino, u.nombre AS usuario
       FROM movimientos_inventario m
       JOIN insumos   i ON i.id = m.insumo_id
       JOIN usuarios  u ON u.id = m.usuario_id
       LEFT JOIN sucursales so ON so.id = m.sucursal_origen_id
       LEFT JOIN sucursales sd ON sd.id = m.sucursal_destino_id
      WHERE ($1::int IS NULL OR m.sucursal_origen_id = $1 OR m.sucursal_destino_id = $1)
      ORDER BY m.fecha DESC, m.id DESC
      LIMIT $2`,
    [enteroONull(req.query.sucursal_id), limite]
  );
  res.json(rows);
});

module.exports = router;
