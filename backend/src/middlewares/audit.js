                                                                // =============================
                                                                // |  MIDDLEWARE DE AUDITORÍA  |
                                                                // =============================


                        //  Registra en bitacora_auditoria cada escritura que salga bien:  quién la hizo, qué acción, en qué tabla, qué
                                                                 //    registro y desde qué IP.
                                               //  Uso en una ruta: router.use(autenticar, auditar('pacientes'));


const pool = require('../db/pool');

                                                     //  Método HTTP → acción que se guarda en la bitácora.

const ACCIONES_POR_METODO = {POST: 'INSERT',PUT: 'UPDATE',PATCH: 'UPDATE',DELETE: 'DELETE',};


                                                                        // =============
                                                                        // |  AUDITAR  |
                                                                        // =============


                                                           //  1.- Las lecturas (GET) no se registran.

                                                //  2.- Se escribe DESPUÉS de responder y solo si fue éxito (2xx).

                        //  3.- Si falla la auditoría no se cae la petición: solo se muestra en los logs y la auditoría nunca debe tumbar  una operación real.
                                                                   

function auditar(tabla) {
  return (req, res, next) => {
    const accion = ACCIONES_POR_METODO[req.method];
    if (!accion) return next();

                                                       //  "finish' = la respuesta ya se envió al cliente.

    res.on('finish', () => {
      if (res.statusCode >= 200 && res.statusCode < 300 && req.usuario) {

                                         //  ID del registro: de la URL (/citas/5) o el que dejó la ruta en res.locals.
        
        const registroId = req.params.id || (res.locals.registroId ?? null);
        pool.query(
          `INSERT INTO bitacora_auditoria (usuario_id, accion, tabla_afectada, registro_id, ip_origen) VALUES ($1,$2,$3,$4,$5)`, [req.usuario.id, accion, tabla, registroId, req.ip]
        ).catch((err) => console.error('Error al auditar:', err.message));
      }
    });
    next();
  };
}

module.exports = { auditar };
