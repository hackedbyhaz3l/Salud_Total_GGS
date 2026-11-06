                                                                  // ========================
                                                                  // |  RUTAS DE PACIENTES  |
                                                                  // ========================


                                             //  Rutas para registrar pacientes y consultar su expediente clínico.
                                             //  Uso: app.use('/api/v1/pacientes', pacientesRoutes); (en server.js)


const express           = require('express');
const { autenticar }    = require('../middlewares/auth');
const { permitirRoles } = require('../middlewares/roles');
const { auditar }       = require('../middlewares/audit');
const { validar }       = require('../middlewares/validate');
const { crearPacienteSchema, editarPacienteSchema } = require('../validators/pacientes');
const pool              = require('../db/pool');
const { conRLS }        = require('../db/rls');

const router = express.Router();
router.use(autenticar, auditar('pacientes'));


                                                                  // ========================
                                                                  // |  REGISTRAR PACIENTE  |
                                                                  // ========================


                                                          //  1.- POST / → Recepción y Administrador.

                                            //  2.- Los datos se validan con crearPacienteSchema antes de guardarse.

router.post('/', permitirRoles('recepcion', 'administrador'), validar(crearPacienteSchema), async (req, res) => {
  const { nombre_completo, fecha_nacimiento, sexo, telefono, email, direccion } = req.body;
  const { rows } = await pool.query(
    `INSERT INTO pacientes (nombre_completo, fecha_nacimiento, sexo, telefono, email, direccion)
     VALUES ($1,$2,$3,$4,$5,$6) RETURNING *`,
    [nombre_completo, fecha_nacimiento, sexo, telefono, email, direccion]
  );
  res.locals.registroId = rows[0].id;
  res.status(201).json(rows[0]);
});


                                                                    // ====================
                                                                    // |  VER EXPEDIENTE  |
                                                                    // ====================


                                                //  1.- GET /:id/expediente → Médico, Administrador y Director.

                                 //  2.- Regresa las consultas del paciente con su receta, de la más reciente a la más antigua.

                               //  3.- Con RLS: el Médico solo ve SUS consultas del paciente; Administrador y Director ven todas.

router.get('/:id/expediente', permitirRoles('medico', 'administrador', 'director'), async (req, res, next) => {
  try {
    const { id } = req.params;
    const rows = await conRLS(req.usuario, async (db) => {
      const r = await db.query(
        `SELECT c.*, r.id AS receta_id, r.contenido AS receta, r.pdf_url FROM consultas c LEFT JOIN recetas r ON r.consulta_id = c.id WHERE c.paciente_id = $1 ORDER BY c.fecha DESC`,
        [id]
      );
      return r.rows;
    });
    res.json(rows);
  } catch (err) {
    next(err);
  }
});

                                                               // ===============================
                                                               // |  LISTAR Y BUSCAR PACIENTES  |
                                                               // ===============================


                                                  //  1.- GET / → Recepción, Administrador, Director y Médico.
                    //  2.- ?buscar=juan → busca por nombre con ILIKE. Los comodines % y _ se escapan: se buscan como texto, no como "todo".
                                               //  3.- ?pagina=1&limite=20 → de 20 en 20 por defecto, máximo 100.
                                    //  4.- Regresa { total, pagina, limite, pacientes } para poder paginar en el frontend.

router.get('/', permitirRoles('recepcion', 'administrador', 'director', 'medico'), async (req, res) => {
  const buscar = String(req.query.buscar || '').trim().slice(0, 100);
  const limite = Math.min(Math.max(parseInt(req.query.limite, 10) || 20, 1), 100);
  const pagina = Math.max(parseInt(req.query.pagina, 10) || 1, 1);
  const filtro = buscar ? `%${buscar.replace(/[\\%_]/g, '\\$&')}%` : null;

  const { rows } = await pool.query(
    `SELECT id, nombre_completo, fecha_nacimiento, sexo, telefono, email, creado_en,
            COUNT(*) OVER() AS total
       FROM pacientes
      WHERE ($1::text IS NULL OR nombre_completo ILIKE $1)
      ORDER BY nombre_completo
      LIMIT $2 OFFSET $3`,
    [filtro, limite, (pagina - 1) * limite]
  );

  const total = rows.length ? Number(rows[0].total) : 0;
  res.json({ total, pagina, limite, pacientes: rows.map(({ total: _t, ...p }) => p) });
});


                                                                    // =====================
                                                                    // |  VER UN PACIENTE  |
                                                                    // =====================


                                                         //  1.- GET /:id → mismos roles que la lista.
                                               //  2.- Regresa todos los datos del paciente, o 404 si no existe.

router.get('/:id', permitirRoles('recepcion', 'administrador', 'director', 'medico'), async (req, res) => {
  const { rows } = await pool.query('SELECT * FROM pacientes WHERE id = $1', [req.params.id]);
  if (!rows[0]) return res.status(404).json({ error: 'Paciente no encontrado' });
  res.json(rows[0]);
});


                                                                    // =====================
                                                                    // |  EDITAR PACIENTE  |
                                                                    // =====================


                                                         //  1.- PUT /:id → Recepción y Administrador.
                                           //  2.- Solo actualiza los campos que vengan (lista blanca del validador).
                                        //  3.- Responde 404 si el paciente no existe. Queda registrado en la bitácora.

router.put('/:id', permitirRoles('recepcion', 'administrador'), validar(editarPacienteSchema), async (req, res) => {
  const campos = Object.keys(req.body);
  const sets = campos.map((campo, i) => `${campo} = $${i + 1}`);
  const valores = campos.map((campo) => req.body[campo]);

  const { rows } = await pool.query(
    `UPDATE pacientes SET ${sets.join(', ')} WHERE id = $${campos.length + 1} RETURNING *`,
    [...valores, req.params.id]
  );
  if (!rows[0]) return res.status(404).json({ error: 'Paciente no encontrado' });
  res.json(rows[0]);
});

module.exports = router;
