                                                             // ==================================
                                                             // |  CONTROLADOR DE AUTENTICACIÓN  |
                                                             // ==================================

                                         //  Maneja el inicio de sesión, la renovación del token y el cierre de sesion.


                                                            //  Rutas que lo usan (routes/auth.js):

                                                            //  POST /api/v1/auth/login    → login()

                                                           //  POST /api/v1/auth/refresh  → refresh()

                                                           //  POST /api/v1/auth/logout   → logout()


const bcrypt          = require('bcrypt');                   // Compara contraseñas con su hash.
const jwt             = require('jsonwebtoken');                // Crea y firma los tokens.
const crypto          = require('crypto');                   // Genera ID'S unicos.
const pool            = require('../db/pool');                 // Conexión a PostgreSQL.
const { loginSchema } = require('../validators/auth');


                                                                   // =======================
                                                                   // |  AJUSTES DE SESIÓN  |
                                                                   // =======================


     //  1.- HASH_FALSO → si el correo no existe se compara contra este hash, así el login tarda lo mismo exista o no (evita enumerar usuarios por tiempo).

          //  2.- SESION_MAX_HORAS → tope de horas de una sesión aunque se renueve el token (por defecto 12). Después hay que volver a iniciar sesión.

                                                    //  3.- FIRMA → los tokens siempre se firman con HS256.

const HASH_FALSO       = bcrypt.hashSync('salud-total-hash-falso', 12);
const SESION_MAX_HORAS = Number(process.env.SESION_MAX_HORAS) || 12;
const FIRMA            = { algorithm: 'HS256', expiresIn: process.env.JWT_EXPIRES_IN || '30m' };



                                                                         // ===========
                                                                         // |  LOGIN  |
                                                                         // ===========


                                          //  1. Valida que vengan correo y contraseña con un minimo de 8 caracteres.

                                                     //  2. Busca al usuario y su rol en la base de datos.

                                                        //  3. Compara la contraseña con el hash bcrypt.

                                                      //  4. Crea un token JWT de 30 min con un id único.

                                                  //  5. Guarda el último acceso y lo registra en la bitácora.


async function login(req, res) {

                                                              //  1. Validar los datos de entrada.

  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'Datos inválidos', detalle: parsed.error.flatten() });
  }
  const { email, password } = parsed.data;


                                                           //  2. Buscar usuario + nombre de su rol.

  const { rows } = await pool.query(
    `SELECT u.id, u.nombre, u.email, u.password_hash, u.sucursal_id, u.activo, r.nombre AS rol FROM usuarios u JOIN roles r ON r.id = u.rol_id WHERE u.email = $1`,
    [email]
  );
  const usuario = rows[0];


                        //  Si no existe o está desactivado: se compara contra HASH_FALSO (mismo tiempo) y se manda un mensaje genérico.
                  //  Cada intento fallido queda en la bitácora como LOGIN_FALLIDO (con el correo que intentaron), para detectar fuerza bruta.

  if (!usuario || !usuario.activo) {
    await bcrypt.compare(password, HASH_FALSO);
    await registrarAuditoria(usuario ? usuario.id : null, 'LOGIN_FALLIDO', null, null, req, { email, motivo: usuario ? 'usuario desactivado' : 'correo no registrado' });
    return res.status(401).json({ error: 'Credenciales inválidas' });
  }


                                                           //  3. Comparar contraseña contra el hash.
  const ok = await bcrypt.compare(password, usuario.password_hash);
  if (!ok) {
    await registrarAuditoria(usuario.id, 'LOGIN_FALLIDO', null, null, req, { email, motivo: 'contraseña incorrecta' });
    return res.status(401).json({ error: 'Credenciales inválidas' });
  }


                            //  4. Crear token JWT con id único (jti, para revocarlo en el logout) y ses = cuándo empezó la sesión.
  const jti = crypto.randomUUID();
  const token = jwt.sign(
    { id: usuario.id, rol: usuario.rol, sucursal_id: usuario.sucursal_id, jti, ses: Math.floor(Date.now() / 1000) },
    process.env.JWT_SECRET,
    FIRMA
  );


                                                                //  5. Último acceso + auditoría
  
  await pool.query('UPDATE usuarios SET ultimo_acceso = now() WHERE id = $1', [usuario.id]);
  await registrarAuditoria(usuario.id, 'LOGIN', null, null, req);

                                        //  Se regresara solo lo necesario, jamas se regresara el hash de la contraseña.
  res.json({ token, usuario: { id: usuario.id, nombre: usuario.nombre, rol: usuario.rol, sucursal_id: usuario.sucursal_id } });

}


                                                                // =============================
                                                                // |  RENOVAR TOKEN (REFRESH)  |
                                                                // =============================


                       //  El frontend lo llama cada 25 min para no perder la sesión y req.usuario viene del middleware autenticar (token
                                                                  //    válido y no revocado).

        //  Rotación: el token viejo se revoca al emitir el nuevo. Si ese token YA se había usado para renovar, responde 401 (alguien lo está reusando).

                            //  Tope: si la sesión ya pasó SESION_MAX_HORAS desde el login, no se renueva y hay que volver a entrar.

async function refresh(req, res) {
  const inicio = req.usuario.ses || 0;
  if (Date.now() / 1000 - inicio > SESION_MAX_HORAS * 3600) {
    await revocarToken(req.usuario.jti, req.usuario.id, req.usuario.exp);
    return res.status(401).json({ error: 'La sesión expiró, inicia sesión de nuevo' });
  }

  const revocado = await revocarToken(req.usuario.jti, req.usuario.id, req.usuario.exp);
  if (!revocado) {
    return res.status(401).json({ error: 'Token ya usado, inicia sesión de nuevo' });
  }

  const jti = crypto.randomUUID();
  const token = jwt.sign(
    { id: req.usuario.id, rol: req.usuario.rol, sucursal_id: req.usuario.sucursal_id, jti, ses: inicio },
    process.env.JWT_SECRET,
    FIRMA
  );
  res.json({ token });
}


                                                                // ============================
                                                                // |  CERRAR SESIÓN (LOGOUT)  |
                                                                // ============================


                         //  Mete el token a la BL para que ya no sirva, aunque todavía no haya expirado, y lo registra en la bitácora.

async function logout(req, res) {
  await revocarToken(req.usuario.jti, req.usuario.id, req.usuario.exp);
  await registrarAuditoria(req.usuario.id, 'LOGOUT', null, null, req);
  res.json({ ok: true });
}


                                                                  // ========================
                                                                  // |  FUNCIONES DE APOYO  |
                                                                  // ========================


                        //  Guarda el token en token_blacklist hasta su fecha de expiración y el middleware autenticar rechaza cualquier
                                                                   //    token que esté aquí.

async function revocarToken(jti, usuarioId, expUnix) {
  if (!jti) return false; // tokens viejos sin jti: dejan de servir solos al expirar
  const expiraEn = new Date(expUnix * 1000);
  const { rowCount } = await pool.query(
    `INSERT INTO token_blacklist (jti, usuario_id, expira_en)
     VALUES ($1, $2, $3) ON CONFLICT (jti) DO NOTHING`,
    [jti, usuarioId, expiraEn]
  );
  return rowCount > 0; // false = ya estaba revocado
}

                                        //  Escribe un evento en bitacora_auditoria (quién, qué, dónde y desde qué IP).
async function registrarAuditoria(usuarioId, accion, tabla, registroId, req, detalle) {
  await pool.query(
    `INSERT INTO bitacora_auditoria (usuario_id, accion, tabla_afectada, registro_id, detalle, ip_origen)
     VALUES ($1,$2,$3,$4,$5,$6)`,
    [usuarioId, accion, tabla, registroId, detalle ? JSON.stringify(detalle) : null, req.ip]
  );
}

module.exports = { login, refresh, logout, revocarToken, registrarAuditoria };
