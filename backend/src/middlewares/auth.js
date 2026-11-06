                                                              // =================================
                                                              // |  MIDDLEWARE DE AUTENTICACIÓN  |
                                                              // =================================


                        //  Protege las rutas: solo deja pasar peticiones con un token como JWT válido, no expirado y que no esté en la lista negra.
                                                          
           //  Si todo está bien, guarda en req.usuario el token con el rol y sucursal ACTUALES de la base ({ id, rol, sucursal_id, jti, exp, ses }).

                                                
                        
const jwt  = require('jsonwebtoken');
const pool = require('../db/pool');


                                                                      // ================
                                                                      // |  AUTENTICAR  |
                                                                      // ================

async function autenticar(req, res, next) {

                                                    //  1.- Leer el header → Authorization: Bearer <token>.

  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;

  if (!token) {
    return res.status(401).json({ error: 'Token requerido' });
  }

                            //  2.- Verificar firma, expiración y que el algoritmo sea HS256 (no acepta tokens con otro algoritmo).

  let payload;
  try {
    payload = jwt.verify(token, process.env.JWT_SECRET, { algorithms: ['HS256'] });
  } catch (err) {
    return res.status(401).json({ error: 'Token inválido o expirado' });
  }

                         //  3.- Una sola consulta: ¿el token está en la lista negra (logout)? y ¿cómo está HOY el usuario en la base?

  const { rows } = await pool.query(
    `SELECT u.activo, u.sucursal_id, r.nombre AS rol,
            EXISTS (SELECT 1 FROM token_blacklist WHERE jti = $2) AS revocado
       FROM usuarios u JOIN roles r ON r.id = u.rol_id
      WHERE u.id = $1`,
    [payload.id, payload.jti || null]
  );
  const actual = rows[0];
  if (actual?.revocado) {
    return res.status(401).json({ error: 'Token revocado, inicia sesión de nuevo' });
  }

                            //  4.- Revisar que el usuario siga activo. Si lo desactivan, pierde el acceso en su siguiente petición.

  if (!actual || !actual.activo) {
    return res.status(401).json({ error: 'Usuario desactivado, inicia sesión de nuevo' });
  }

                //  5.- Token válido → pasar los datos a la ruta con el rol y la sucursal de la BASE (si le cambian el rol, aplica al momento).

  req.usuario = { ...payload, rol: actual.rol, sucursal_id: actual.sucursal_id };
  next();
}

module.exports = { autenticar };
