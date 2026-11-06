                                                                    // =====================
                                                                    // |  RUTAS DE COBROS  |
                                                                    // =====================


                                //  Cobra consultas y servicios, con una o varias formas de pago, y cierra la caja con el corte.
                                                //  Uso: app.use('/api/v1/cobros', cobrosRoutes); (en server.js)


const express                           = require('express');
const { autenticar }                    = require('../middlewares/auth');
const { permitirRoles }                 = require('../middlewares/roles');
const { auditar }                       = require('../middlewares/audit');
const { validar }                       = require('../middlewares/validate');
const { crearCobroSchema, corteSchema } = require('../validators/cobros');
const pool                              = require('../db/pool');

const router = express.Router();
router.use(autenticar, auditar('cobros'));


                                                                    // ====================
                                                                    // |  ROLES Y FECHAS  |
                                                                    // ====================


                                             //  1.- VER → pueden ver cobros y cortes (el Director solo consulta).

                                                     //  2.- COBRAR → pueden cobrar y hacer corte de caja.

                            //  3.- Las fechas se calculan en hora de México: así un cobro de las 11 pm no cae en el día siguiente.

const VER    = ['cajero', 'recepcion', 'administrador', 'director'];
const COBRAR = ['cajero', 'recepcion', 'administrador'];

const ZONA = 'America/Mexico_City';
const HOY  = `(now() AT TIME ZONE '${ZONA}')::date`;

const fechaODefault = (f) => (/^\d{4}-\d{2}-\d{2}$/.test(f || '') ? f : null);
const enteroONull   = (n) => (Number.isInteger(Number(n)) && Number(n) > 0 ? Number(n) : null);
const centavos      = (n) => Math.round(Number(n) * 100);


                                                                 // ===========================
                                                                 // |  CATÁLOGO DE SERVICIOS  |
                                                                 // ===========================


                                  //  - GET /servicios → lista de servicios con su precio (consulta general, curación, etc.).

router.get('/servicios', permitirRoles(...VER), async (req, res) => {
  const { rows } = await pool.query('SELECT id, nombre, tipo, precio_base FROM servicios ORDER BY tipo, nombre');
  res.json(rows);
});


                                                                 // ==========================
                                                                 // |  CONSULTAS POR COBRAR  |
                                                                 // ==========================


                                     //  1.- GET /pendientes?fecha=YYYY-MM-DD → consultas del día que todavía no se cobran.

                            //  2.- Usa la función consultas_por_cobrar: el cajero ve paciente y médico, pero NUNCA el diagnóstico.

router.get('/pendientes', permitirRoles(...COBRAR), async (req, res) => {
  const { rows } = await pool.query('SELECT * FROM consultas_por_cobrar($1)', [fechaODefault(req.query.fecha)]);
  res.json(rows);
});


                                                                     // ===================
                                                                     // |  LISTAR COBROS  |
                                                                     // ===================


                                  //  1.- GET /?fecha=YYYY-MM-DD&sucursal_id=1 → cobros del día (si no mandas fecha, es hoy).

                                          //  2.- El Cajero solo ve los cobros que él hizo; los demás roles ven todos.

                                                //  3.- Cada cobro trae sus formas de pago en una lista (pagos).

router.get('/', permitirRoles(...VER), async (req, res) => {
  const soloMios = req.usuario.rol === 'cajero' ? req.usuario.id : null;
  const { rows } = await pool.query(
    `SELECT co.id, co.fecha, co.total, co.consulta_id, co.sucursal_id,
            p.nombre_completo AS paciente, s.nombre AS sucursal, u.nombre AS cajero,
            COALESCE(json_agg(json_build_object('forma_pago', pg.forma_pago, 'monto', pg.monto) ORDER BY pg.id)
                     FILTER (WHERE pg.id IS NOT NULL), '[]') AS pagos
       FROM cobros co
       JOIN pacientes  p ON p.id = co.paciente_id
       JOIN sucursales s ON s.id = co.sucursal_id
       JOIN usuarios   u ON u.id = co.cajero_id
       LEFT JOIN pagos pg ON pg.cobro_id = co.id
      WHERE (co.fecha AT TIME ZONE '${ZONA}')::date = COALESCE($1::date, ${HOY})
        AND ($2::int IS NULL OR co.sucursal_id = $2)
        AND ($3::int IS NULL OR co.cajero_id = $3)
      GROUP BY co.id, p.nombre_completo, s.nombre, u.nombre
      ORDER BY co.fecha DESC`,
    [fechaODefault(req.query.fecha), enteroONull(req.query.sucursal_id), soloMios]
  );
  res.json(rows);
});


                                                                    // =====================
                                                                    // |  REGISTRAR COBRO  |
                                                                    // =====================


                                                      //  1.- POST / → Cajero, Recepción y Administrador.

                       //  2.- Con consulta_id: revisa que exista y que no esté cobrada; el paciente y la sucursal salen de la consulta.

                   //  3.- Con servicios: el total lo calcula el backend con los precios de la base (el frontend no puede inventar precios).

                     //  4.- La suma de los pagos tiene que ser EXACTAMENTE el total (se compara en centavos para no fallar por decimales).

                               //  5.- Todo va en una transacción: cobro + cargos + pagos se guardan juntos, o no se guarda nada.

router.post('/', permitirRoles(...COBRAR), validar(crearCobroSchema), async (req, res) => {
  let { consulta_id, paciente_id, sucursal_id, total, servicios, pagos } = req.body;

                                                               //  Paso 1: datos de la consulta.

  if (consulta_id) {
    const { rows } = await pool.query('SELECT paciente_id, sucursal_id FROM consultas_por_cobrar(NULL, $1)', [consulta_id]);
    if (!rows.length) return res.status(409).json({ error: 'La consulta no existe o ya fue cobrada.' });
    ({ paciente_id, sucursal_id } = rows[0]);
  }

                                                             //  Paso 2: precios desde el catálogo.

  let cargos = [];
  if (servicios) {
    const ids = [...new Set(servicios.map((s) => s.servicio_id))];
    const { rows } = await pool.query('SELECT id, precio_base FROM servicios WHERE id = ANY($1::int[])', [ids]);
    const precios = new Map(rows.map((r) => [r.id, r.precio_base]));
    if (precios.size !== ids.length) return res.status(400).json({ error: 'Uno de los servicios no existe.' });
    cargos = servicios.map((s) => ({ ...s, precio: precios.get(s.servicio_id) }));
    total = cargos.reduce((suma, c) => suma + centavos(c.precio) * c.cantidad, 0) / 100;
  }

                                                        //  Paso 3: que los pagos cuadren con el total.

  const pagado = pagos.reduce((suma, p) => suma + centavos(p.monto), 0);
  if (pagado !== centavos(total)) {
    return res.status(400).json({ error: `Los pagos ($${(pagado / 100).toFixed(2)}) no cuadran con el total ($${Number(total).toFixed(2)}).` });
  }

                                                          //  Paso 4: guardar todo en una transacción.

  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const { rows } = await client.query(
      `INSERT INTO cobros (consulta_id, paciente_id, sucursal_id, cajero_id, total)
       VALUES ($1,$2,$3,$4,$5) RETURNING *`,
      [consulta_id ?? null, paciente_id, sucursal_id, req.usuario.id, total]
    );
    const cobro = rows[0];

    if (consulta_id) {
      for (const c of cargos) {
        await client.query(
          `INSERT INTO cargos_consulta (consulta_id, servicio_id, cantidad, precio_unitario) VALUES ($1,$2,$3,$4)`,
          [consulta_id, c.servicio_id, c.cantidad, c.precio]
        );
      }
    }

    for (const p of pagos) {
      await client.query(`INSERT INTO pagos (cobro_id, forma_pago, monto) VALUES ($1,$2,$3)`, [cobro.id, p.forma_pago, p.monto]);
    }

    await client.query('COMMIT');
    res.locals.registroId = cobro.id;
    res.status(201).json(cobro);
  } catch (err) {

                           //  Algo falló: se deshace todo. Si la consulta ya se cobró al mismo tiempo, manejarErrores responde 409.

    await client.query('ROLLBACK').catch(() => {});
    throw err;
  } finally {
    client.release();
  }
});


                                                                    // =====================
                                                                    // |  RESUMEN DE CAJA  |
                                                                    // =====================


                                     //  1.- Suma lo que cobró el usuario HOY en esa sucursal, separado por forma de pago.

                   //  2.- efectivo_pendiente = efectivo cobrado − lo que ya entregó en cortes anteriores de hoy (por si hay varios turnos).

                                         //  3.- Lo usan GET /resumen (para mostrarlo) y POST /corte (para guardarlo).

async function resumenCaja(db, cajeroId, sucursalId) {
  const formas = await db.query(
    `SELECT pg.forma_pago, SUM(pg.monto) AS total
       FROM cobros co JOIN pagos pg ON pg.cobro_id = co.id
      WHERE co.cajero_id = $1 AND co.sucursal_id = $2 AND (co.fecha AT TIME ZONE '${ZONA}')::date = ${HOY}
      GROUP BY pg.forma_pago`,
    [cajeroId, sucursalId]
  );
  const cortado = await db.query(
    `SELECT COALESCE(SUM(monto_sistema), 0) AS total FROM cortes_caja
      WHERE cajero_id = $1 AND sucursal_id = $2 AND fecha = ${HOY}`,
    [cajeroId, sucursalId]
  );
  const efectivo = formas.rows.find((f) => f.forma_pago === 'efectivo')?.total ?? 0;
  const pendiente = (centavos(efectivo) - centavos(cortado.rows[0].total)) / 100;
  return { formas: formas.rows, efectivo_cortado: Number(cortado.rows[0].total), efectivo_pendiente: pendiente };
}

                                    //  - GET /resumen?sucursal_id=1 → lo que lleva cobrado hoy el usuario en esa sucursal.

router.get('/resumen', permitirRoles(...COBRAR), async (req, res) => {
  const sucursalId = enteroONull(req.query.sucursal_id);
  if (!sucursalId) return res.status(400).json({ error: 'Falta sucursal_id.' });
  res.json(await resumenCaja(pool, req.usuario.id, sucursalId));
});


                                                                     // ===================
                                                                     // |  CORTE DE CAJA  |
                                                                     // ===================


                         //  1.- POST /corte → cierra la caja del usuario: guarda lo que dice el sistema y lo que contó (monto_fisico).

                          //  2.- La diferencia (físico − sistema) la calcula la base sola: negativa = falta dinero, positiva = sobra.

                                 //  3.- Si no hay efectivo nuevo desde el último corte, responde 409 (no hay nada que cortar).

router.post('/corte', permitirRoles(...COBRAR), validar(corteSchema), async (req, res) => {
  const { sucursal_id, turno, monto_fisico } = req.body;
  const client = await pool.connect();
  try {
    await client.query('BEGIN');

                          //  Bloquea los cortes de este cajero mientras se calcula, para que dos clics seguidos no hagan dos cortes.

    await client.query('SELECT pg_advisory_xact_lock($1)', [req.usuario.id]);
    const { efectivo_pendiente } = await resumenCaja(client, req.usuario.id, sucursal_id);
    if (efectivo_pendiente <= 0) {
      await client.query('ROLLBACK');
      return res.status(409).json({ error: 'No hay efectivo nuevo para cortar.' });
    }

    const { rows } = await client.query(
      `INSERT INTO cortes_caja (sucursal_id, cajero_id, fecha, turno, monto_sistema, monto_fisico)
       VALUES ($1, $2, ${HOY}, $3, $4, $5) RETURNING *`,
      [sucursal_id, req.usuario.id, turno ?? null, efectivo_pendiente, monto_fisico]
    );
    await client.query('COMMIT');
    res.locals.registroId = rows[0].id;
    res.status(201).json(rows[0]);
  } catch (err) {
    await client.query('ROLLBACK').catch(() => {});
    throw err;
  } finally {
    client.release();
  }
});


                                                                     // ===================
                                                                     // |  LISTAR CORTES  |
                                                                     // ===================


                                      //  1.- GET /cortes?fecha=YYYY-MM-DD → cortes del día (si no mandas fecha, es hoy).

                                       //  2.- Cajero y Recepción ven solo los suyos; Administrador y Director ven todos.

router.get('/cortes', permitirRoles(...VER), async (req, res) => {
  const soloMios = ['cajero', 'recepcion'].includes(req.usuario.rol) ? req.usuario.id : null;
  const { rows } = await pool.query(
    `SELECT cc.*, s.nombre AS sucursal, u.nombre AS cajero
       FROM cortes_caja cc
       JOIN sucursales s ON s.id = cc.sucursal_id
       JOIN usuarios   u ON u.id = cc.cajero_id
      WHERE cc.fecha = COALESCE($1::date, ${HOY})
        AND ($2::int IS NULL OR cc.cajero_id = $2)
      ORDER BY cc.id DESC`,
    [fechaODefault(req.query.fecha), soloMios]
  );
  res.json(rows);
});

module.exports = router;
