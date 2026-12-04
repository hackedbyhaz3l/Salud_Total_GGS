                                                               // ===============================
                                                               // |  MANEJO CENTRAL DE ERRORES  |
                                                               // ===============================

                        //  1.- Cualquier error que truene en una ruta (incluidos los async), termina aquí, gracias a `express-async-errors` en  en server.js.
                                                                    

                                                  //  2.- Así la API responde con un mensaje claro y NUNCA se cae.


                       //  3.- Los errores de PostgreSQL se traducen a respuestas útiles, sin exponer detalles internos de la base de datos.


const { registrarError } = require('../logs');

const ERRORES_PG = {
  '23505': [409, 'El registro ya existe o el horario está ocupado.'],   // unique_violation
  '23503': [400, 'Hace referencia a un registro que no existe.'],       // foreign_key_violation
  '23502': [400, 'Falta un dato obligatorio.'],                         // not_null_violation
  '23514': [400, 'Un dato no cumple las reglas permitidas.'],           // check_violation
  '22P02': [400, 'Formato de dato inválido.'],                          // invalid_text_representation
  '22007': [400, 'Formato de fecha u hora inválido.'],                  // invalid_datetime_format
  '22008': [400, 'Fecha u hora fuera de rango.'],                       // datetime_field_overflow
  '22003': [400, 'Número fuera de rango.'],                             // numeric_value_out_of_range
  '42501': [403, 'No tienes permiso para esta acción.'],                // RLS / privilegios
};

                                                                 // ==========================
                                                                 // |  Rutas que no existen  |
                                                                 // ==========================


function noEncontrado(req, res) {
  res.status(404).json({ error: 'Ruta no encontrada' });
}


                                                                // ============================
                                                                // |  Errores de toda la API  |
                                                                // ============================


                                                          //  1.- peslint-disable-next-line no-unused-vars
function manejarErrores(err, req, res, next) {

                                       //  - Todo error queda en los logs del servidor (pestaña Servidor de la Bitácora).

  registrarError(err, req);

                                                                //  2.- JSON mal formado en el body
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'JSON inválido' });
  }
                                                                   //  3.- Body demasiado grande
  if (err.type === 'entity.too.large') {
    return res.status(413).json({ error: 'La petición es demasiado grande' });
  }

  const pg = ERRORES_PG[err.code];
  if (pg) {
    return res.status(pg[0]).json({ error: pg[1] });
  }

  console.error(`[${new Date().toISOString()}] ${req.method} ${req.originalUrl}`, err);
  res.status(500).json({ error: 'Error interno del servidor' });
}

module.exports = { noEncontrado, manejarErrores };
