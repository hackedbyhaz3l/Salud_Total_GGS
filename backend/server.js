                                                                 // ==========================
                                                                 //  |  SERVIDOR DE LA API  |
                                                                 // ==========================


                 //  Punto de entrada del backend: carga la configuración, activa la seguridad, registra todas las rutas y arranca el servidor.
                                                      //  Uso: node server.js  (o npm run dev / npm start)


require('dotenv').config();
const express = require('express');
require('express-async-errors');
const helmet = require('helmet');
const cors = require('cors');
const rateLimit = require('express-rate-limit');


                                                                    // =====================
                                                                    //  |  IMPORTACIONES  |
                                                                    // =====================


                                            //  1.- dotenv → lee las variables de backend/.env (puerto, base de datos, JWT).

                                           //  2.- express-async-errors → manda los errores de rutas async a manejarErrores (la API no se cae).

                                                      //  3.- helmet, cors y express-rate-limit → seguridad.

                                                    //  4.- Abajo: cada archivo de rutas y el manejo de errores.

const authRoutes = require('./src/routes/auth');
const citasRoutes = require('./src/routes/citas');
const pacientesRoutes = require('./src/routes/pacientes');
const consultasRoutes = require('./src/routes/consultas');
const cobrosRoutes = require('./src/routes/cobros');
const inventarioRoutes = require('./src/routes/inventario');
const panelRoutes = require('./src/routes/panel');
const medicosRoutes = require('./src/routes/medicos');
const bitacoraRoutes = require('./src/routes/bitacora');
const { registrarPeticiones } = require('./src/logs');
const { noEncontrado, manejarErrores } = require('./src/middlewares/errores');

const app = express();


                                                                        // =============
                                                                        //  |  PROXY  |
                                                                        // =============


                                    //  1.- La API corre detrás de Nginx. Con trust proxy, Express lee la IP real del cliente.

                                           //  2.- Sin esto, el rate limit vería a todos con la misma IP (la de Nginx).

app.set('trust proxy', 1);


                                                                      // =================
                                                                      //  |  SEGURIDAD  |
                                                                      // =================


                                                          //  1.- helmet → agrega headers de seguridad:

                                  //  2.- CSP: solo se cargan scripts y recursos del mismo sitio; nada de objetos ni iframes.

                                                 //  3.- HSTS: obliga al navegador a usar HTTPS durante 1 año.

                                 //  4.- cors → solo deja llamar a la API desde los orígenes de CORS_ORIGIN (separados por coma).

                                 //  5.-express.json → lee el body en JSON, con límite de 1 MB para evitar peticiones gigantes.

app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc: ["'self'"],
      objectSrc: ["'none'"],
      frameAncestors: ["'none'"],
    },
  },
  hsts: { maxAge: 31536000, includeSubDomains: true, preload: true },
}));
app.use(cors({ origin: (process.env.CORS_ORIGIN || '').split(',') }));
app.use(express.json({ limit: '1mb' }));


                                                             // ===================================
                                                             //  |  LÍMITE GLOBAL DE PETICIONES  |
                                                             // ===================================


                                               //  1.- Máximo 300 peticiones cada 15 minutos por IP en toda la API.

                                      //  2.- El login tiene su propio límite, más estricto (5 intentos), en routes/auth.js.

const limitadorGlobal = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 300,
  standardHeaders: true,
  legacyHeaders: false,
});

     //  - Guarda cada petición (método, ruta, estado, tiempo) para la pestaña Servidor de la Bitácora. Va antes del límite para registrar también los 429.

app.use('/api/', registrarPeticiones);
app.use('/api/', limitadorGlobal);


                                                                        // =============
                                                                        //  |  RUTAS  |
                                                                        // =============


                                    //  1.- GET /api/v1/salud → revisa que la API esté viva (la usa el healthcheck de Docker).

                                           //  2.- Cada módulo tiene su archivo en src/routes/ y cuelga de /api/v1/...

app.get('/api/v1/salud', (req, res) => res.json({ status: 'ok' }));

app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/citas', citasRoutes);
app.use('/api/v1/pacientes', pacientesRoutes);
app.use('/api/v1/consultas', consultasRoutes);
app.use('/api/v1/cobros', cobrosRoutes);
app.use('/api/v1/inventario', inventarioRoutes);
app.use('/api/v1/panel', panelRoutes);
app.use('/api/v1/medicos', medicosRoutes);
app.use('/api/v1/bitacora', bitacoraRoutes);


                                                                       // ===============
                                                                       //  |  ERRORES  |
                                                                       // ===============


                                                //  1.- noEncontrado → cualquier ruta que no exista responde 404.

                                          //  2.- manejarErrores → atrapa todos los errores y responde un mensaje claro.

                                                     //  3.- Van AL FINAL porque Express los revisa en orden.

app.use(noEncontrado);
app.use(manejarErrores);


                                                                      // ================
                                                                      //  |  ARRANCAR  |
                                                                      // ================


                                           //  1.- Escucha en el puerto de PORT (backend/.env) o en el 3000 si no hay.

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`API escuchando en puerto ${PORT}`));
