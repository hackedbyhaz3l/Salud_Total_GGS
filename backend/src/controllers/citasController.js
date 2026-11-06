                                                                 // ==========================
                                                                 // |  CONTROLADOR DE CITAS  |
                                                                 // ==========================


                                                         //  Listar, crear, modificar y cancelar citas.


                                                            //  Rutas que lo usan (routes/citas.js):

                                                    //  GET   /api/v1/citas → listarCitas().
                                                    //  POST  /api/v1/citas → crearCita().
                                                    //  PUT   /api/v1/citas/:id → modificarCita().
                                                    //  PATCH /api/v1/citas/:id/cancelar → cancelarCita()\.


const pool                = require('../db/pool');
const { crearCitaSchema } = require('../validators/citas');


                                                                     // ==================
                                                                     // |  LISTAR CITAS  |
                                                                     // ==================


                                                            //  Filtros opcionales por query string:

                                                     //  1.- /citas?sucursal_id=1&medico_id=2&fecha=2026-10-01

                             //  1.- Arma el WHERE solo con los filtros que lleguen, usando parámetros ($1, $2, etc) para evitar SQLi.

                            //  2.- Regresa también el nombre del paciente, del médico y de la sucursal para mostrarlos en pantalla.


async function listarCitas(req, res) {
  const { sucursal_id, medico_id, fecha } = req.query;
  const condiciones = [];
  const valores = [];


                                   //  3.- Si quien consulta es Médico, solo ve SUS citas (se ignora el medico_id que mande).

  let medicoFiltro = medico_id;
  if (req.usuario.rol === 'medico') {
    const { rows } = await pool.query('SELECT id FROM medicos WHERE usuario_id = $1 AND activo = TRUE', [req.usuario.id]);
    if (!rows[0]) return res.json([]);
    medicoFiltro = rows[0].id;
  }

  if (sucursal_id)  { valores.push(sucursal_id);  condiciones.push(`c.sucursal_id = $${valores.length}`); }
  if (medicoFiltro) { valores.push(medicoFiltro); condiciones.push(`c.medico_id = $${valores.length}`); }
  if (fecha)       { valores.push(fecha);       condiciones.push(`c.fecha = $${valores.length}`); }

  const where = condiciones.length ? `WHERE ${condiciones.join(' AND ')}` : '';
  const { rows } = await pool.query(
    `SELECT c.*, p.nombre_completo AS paciente, m.nombre_completo AS medico, s.nombre AS sucursal
       FROM citas c
       JOIN pacientes  p ON p.id = c.paciente_id
       JOIN medicos    m ON m.id = c.medico_id
       JOIN sucursales s ON s.id = c.sucursal_id
       ${where}
      ORDER BY c.fecha, c.hora_inicio`,
    valores
  );
  res.json(rows);
}


                                                                      // ================
                                                                      // |  CREAR CITA  |
                                                                      // ================


                                                                //  1. Valida los datos con Zod.

                                                  //  2. Inserta la cita (creado_por = usuario que la agenda).

                       //  3. Si el médico ya tiene cita activa a esa hora → 409,  (lo detecta el índice único uq_cita_medico_horario de la BD).
                                                                        


async function crearCita(req, res) {
  const parsed = crearCitaSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'Datos inválidos', detalle: parsed.error.flatten() });
  }
  const { paciente_id, medico_id, sucursal_id, fecha, hora_inicio, hora_fin } = parsed.data;

  try {
    const resultado = await pool.query(
      `INSERT INTO citas
         (paciente_id, medico_id, sucursal_id, fecha, hora_inicio, hora_fin, creado_por)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING *`,
      [paciente_id, medico_id, sucursal_id, fecha, hora_inicio, hora_fin, req.usuario.id]
    );
    res.status(201).json(resultado.rows[0]);
  } catch (error) {
                                                    //  23505 = violación de índice único → horario ocupado.
    if (error.code === '23505') {
      return res.status(409).json({ error: 'El horario ya está ocupado' });
    }
    throw error; // lo traduce manejarErrores (ej. médico inexistente → 400)
  }
}


                                                                    // ====================
                                                                    // |  MODIFICAR CITA  |
                                                                    // ====================


                       //  1.- Solo actualiza los campos que vengan en el body, la lista `campos` es la WL: cualquier otro campo (por ejemplo, `estado` o `creado_por`) se ignora.
                                                           

async function modificarCita(req, res) {
  const { id } = req.params;
  const campos = ['fecha', 'hora_inicio', 'hora_fin', 'medico_id', 'sucursal_id'];
  const sets = [];
  const valores = [];

  for (const campo of campos) {
    if (req.body[campo] !== undefined) {
      valores.push(req.body[campo]);
      sets.push(`${campo} = $${valores.length}`);
    }
  }
  if (!sets.length) return res.status(400).json({ error: 'Nada que actualizar' });

  valores.push(id);
  const { rows } = await pool.query(
    `UPDATE citas SET ${sets.join(', ')} WHERE id = $${valores.length} RETURNING *`,
    valores
  );
  if (!rows[0]) return res.status(404).json({ error: 'Cita no encontrada' });
  res.json(rows[0]);
}


                                                                     // ===================
                                                                     // |  CANCELAR CITA  |
                                                                     // ===================


                       //  1.- No se borra: se cambia su estado a "cancelada" para conservar el historial. Al cancelarla, ese horario y queda libre para otra cita.
                                                                 

async function cancelarCita(req, res) {
  const { id } = req.params;
  const { rows } = await pool.query(
    `UPDATE citas SET estado = 'cancelada' WHERE id = $1 RETURNING *`,
    [id]
  );
  if (!rows[0]) return res.status(404).json({ error: 'Cita no encontrada' });
  res.json(rows[0]);
}

module.exports = { listarCitas, crearCita, modificarCita, cancelarCita };
