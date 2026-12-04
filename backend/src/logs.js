                                                                   // =======================
                                                                   // |  LOGS DEL SERVIDOR  |
                                                                   // =======================


                         //  1.- Guarda en memoria las últimas peticiones a la API y los errores, para verlos en la pantalla Bitácora.

                        //  2.- Solo se guardan los últimos 300 de cada uno (los viejos se van borrando). Al reiniciar la API se vacían.

                   //  3.- Nunca guarda contraseñas, tokens, cuerpos de petición ni el texto de búsqueda (la URL se guarda sin ?parámetros).

                //  4.- Uso: registrarPeticiones (middleware en server.js), registrarError (en errores.js) y listar() (ruta /bitacora/servidor).


const MAXIMO = 300;
const peticiones = [];
const errores = [];

function guardar(lista, dato) {
  lista.push(dato);
  if (lista.length > MAXIMO) lista.shift();
}


                                                                 // ==========================
                                                                 // |  REGISTRAR PETICIONES  |
                                                                 // ==========================


                               //  1.- Al terminar cada respuesta guarda: hora, método, ruta, estado, cuánto tardó, usuario e IP.

                                  //  2.- No guarda /salud porque Docker la pide cada rato (healthcheck) y llenaría la lista.

function registrarPeticiones(req, res, next) {
  const inicio = process.hrtime.bigint();
  res.on('finish', () => {
    const ruta = req.originalUrl.split('?')[0];
    if (ruta === '/api/v1/salud') return;
    guardar(peticiones, {
      fecha: new Date().toISOString(),
      metodo: req.method,
      ruta,
      estado: res.statusCode,
      ms: Number((process.hrtime.bigint() - inicio) / 1000000n),
      usuario_id: req.usuario?.id ?? null,
      rol: req.usuario?.rol ?? null,
      ip: req.ip,
    });
  });
  next();
}


                                                                   // =======================
                                                                   // |  REGISTRAR ERRORES  |
                                                                   // =======================


                                //  - Guarda el mensaje y el código del error (sin el stack completo), con la ruta y el usuario.

function registrarError(err, req) {
  guardar(errores, {
    fecha: new Date().toISOString(),
    metodo: req.method,
    ruta: req.originalUrl.split('?')[0],
    mensaje: String(err.message || err).slice(0, 300),
    codigo: err.code || null,
    usuario_id: req.usuario?.id ?? null,
    ip: req.ip,
  });
}


                                                                        // ============
                                                                        // |  LISTAR  |
                                                                        // ============


                                                     //  - Regresa copias, de la más nueva a la más vieja.

function listar() {
  return { peticiones: [...peticiones].reverse(), errores: [...errores].reverse(), maximo: MAXIMO };
}

module.exports = { registrarPeticiones, registrarError, listar };
