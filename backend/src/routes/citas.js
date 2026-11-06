                                                                    // ====================
                                                                    // |  RUTAS DE CITAS  |
                                                                    // ====================


                          // 1.-  Rutas para listar, crear, modificar y cancelar citas. La lógica está en controllers/citasController.js.
                                                 //  3.- Uso: app.use('/api/v1/citas', citasRoutes); (en server.js)


const express           = require('express');
const { autenticar }    = require('../middlewares/auth');
const { permitirRoles } = require('../middlewares/roles');
const { auditar }       = require('../middlewares/audit');
const {
  listarCitas, crearCita, modificarCita, cancelarCita,
} = require('../controllers/citasController');

const router = express.Router();


                                                                      // ================
                                                                      // |  PROTECCIÓN  |
                                                                      // ================


                                                       //  1.- Todas las rutas piden token (autenticar).

                                  //  2.- Las escrituras (POST, PUT, PATCH) se registran en la bitácora con la tabla 'citas'.

router.use(autenticar, auditar('citas'));





                                                                         // ===========
                                                                         // |  RUTAS  |
                                                                         // ===========


                         //  1.-  GET   / → lista citas. Filtros opcionales: ?sucursal_id=&medico_id=&fecha= (Recepción, Administrador, Director).   

                        //  2.- POST  / → crea una cita. Si el médico ya tiene cita a esa hora responde 409 (Recepción, Administrador).

                       //  3.-  PUT   /:id → modifica fecha, horas, médico o sucursal (Recepción, Administrador).

                      //  4.- PATCH /:id/cancelar  → cambia el estado a 'cancelada', no la borra (Recepción, Administrador).


                      

router.get('/', permitirRoles('recepcion', 'administrador', 'director', 'medico'), listarCitas);
router.post('/', permitirRoles('recepcion', 'administrador'), crearCita);
router.put('/:id', permitirRoles('recepcion', 'administrador'), modificarCita);
router.patch('/:id/cancelar', permitirRoles('recepcion', 'administrador'), cancelarCita);

module.exports = router;
