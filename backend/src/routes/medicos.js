                                                                   // ======================
                                                                   // |  RUTAS DE MÉDICOS  |
                                                                   // ======================


                                            //  1.- Rutas para listar médicos (para agendar citas) y registrar su ficha.
                                               //  1.1.- Uso: app.use('/api/v1/medicos', medicosRoutes); (en server.js)


const express           = require('express');
const { autenticar }    = require('../middlewares/auth');
const { permitirRoles } = require('../middlewares/roles');
const { auditar }       = require('../middlewares/audit');
const { validar }       = require('../middlewares/validate');
const { crearMedicoSchema } = require('../validators/medicos');
const pool              = require('../db/pool');

const router = express.Router();
router.use(autenticar, auditar('medicos'));


                                                                    // ====================
                                                                    // |  LISTAR MÉDICOS  |
                                                                    // ====================


                                      //  1.- GET / → cualquier usuario con sesión (recepción lo usa para agendar citas).
                                     //  2.- Por defecto solo los activos; ?todos=1 incluye los inactivos.
                                    //  3.- ?especialidad=pediatría → filtra por especialidad.
                                  //  4.- No regresa la comisión: ese dato solo lo ven Administrador y Director en otros reportes.

router.get('/', async (req, res) => {
  const todos = req.query.todos === '1';
  const especialidad = (req.query.especialidad || '').trim() || null;

  const { rows } = await pool.query(
    `SELECT id, nombre_completo, especialidad, cedula_profesional, activo
       FROM medicos
      WHERE ($1::boolean OR activo = TRUE)
        AND ($2::text IS NULL OR especialidad ILIKE $2)
      ORDER BY nombre_completo`,
    [todos, especialidad]
  );
  res.json(rows);
});


                                                                   // ======================
                                                                   // |  REGISTRAR MÉDICO  |
                                                                   // ======================


                                                          //  1.- POST / → solo Administrador.
                                    //  2.- Si se manda usuario_id, ese usuario debe tener rol Médico y no tener ya otra ficha.
                                                         //  3.- Responde 201 con la ficha creada.

                                                         
router.post('/', permitirRoles('administrador'), validar(crearMedicoSchema), async (req, res) => {
  const { usuario_id, nombre_completo, cedula_profesional, especialidad, comision_pct } = req.body;

  if (usuario_id) {
    const { rows } = await pool.query(
      `SELECT r.nombre AS rol FROM usuarios u JOIN roles r ON r.id = u.rol_id WHERE u.id = $1`,
      [usuario_id]
    );
    if (!rows[0]) return res.status(400).json({ error: 'El usuario no existe' });
    if (rows[0].rol !== 'medico') return res.status(400).json({ error: 'El usuario no tiene rol de médico' });
  }

  const { rows } = await pool.query(
    `INSERT INTO medicos (usuario_id, nombre_completo, cedula_profesional, especialidad, comision_pct) VALUES ($1, $2, $3, $4, COALESCE($5, 70.00)) RETURNING *`,
    [usuario_id ?? null, nombre_completo, cedula_profesional, especialidad ?? null, comision_pct ?? null]
  );
  res.locals.registroId = rows[0].id;
  res.status(201).json(rows[0]);
});

module.exports = router;
