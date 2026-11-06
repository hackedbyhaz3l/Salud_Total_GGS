                                                                // ============================
                                                                // |  RUTAS DE AUTENTICACIÓN  |
                                                                // ============================


                       //  1.- Rutas para iniciar sesión, renovar el token y cerrar sesión. La lógica está en controllers/authController.js.
                                                  // 2.- Uso: app.use('/api/v1/auth', authRoutes); (en server.js)


const express        = require('express');
const rateLimit      = require('express-rate-limit');
const { login, refresh, logout } = require('../controllers/authController');
const { autenticar } = require('../middlewares/auth');

const router = express.Router();


                                                                  // ========================
                                                                  // |  LÍMITE DE INTENTOS  |
                                                                  // ========================


                                                   //  1.- Máximo 5 intentos de login cada 15 minutos por IP.

                                               //  2.-  Al pasarse responde 429 con el mensaje "Demasiados intentos".

                                //  3.-  standardHeaders manda al cliente los headers RateLimit-* (cuántos intentos le quedan).


const limitadorLogin = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 5,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Demasiados intentos, intenta más tarde' },
});


                                                                         // ===========
                                                                         // |  RUTAS  |
                                                                         // ===========


                                           //  1.-  POST /login   → público, con límite de intentos. Regresa el token y los datos del usuario.

                                                    //  2.-  POST /refresh → requiere token. Revoca el actual y entrega uno nuevo.

                                             //  3,-  POST /logout  → requiere token. Lo manda a la lista negra para que ya no sirva.

router.post('/login', limitadorLogin, login);
router.post('/refresh', autenticar, refresh);
router.post('/logout', autenticar, logout);

module.exports = router;
