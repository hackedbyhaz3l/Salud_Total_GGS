                                                                   // =======================
                                                                   // |  RUTAS DE BITÁCORA  |
                                                                   // =======================


                            //  Bitácora de auditoría (quién hizo qué y cuándo) y logs del servidor. Solo Director y Administrador.
                                              //  Uso: app.use('/api/v1/bitacora', bitacoraRoutes); (en server.js)


const express           = require('express');
const { autenticar }    = require('../middlewares/auth');
const { permitirRoles } = require('../middlewares/roles');
const pool              = require('../db/pool');
const logs              = require('../logs');

const router = express.Router();
router.use(autenticar, permitirRoles('director', 'administrador'));

const ZONA = 'America/Mexico_City';
const entero = (n) => (Number.isInteger(Number(n)) && Number(n) > 0 ? Number(n) : null);
const fecha = (f) => (/^\d{4}-\d{2}-\d{2}$/.test(String(f || '')) ? f : null);
const texto = (t) => (/^[A-Za-z_]{1,50}$/.test(String(t || '')) ? String(t) : null);


                                                                 // ===========================
                                                                 // |  BITÁCORA DE AUDITORÍA  |
                                                                 // ===========================


                       //  1.- GET /?usuario_id=&accion=&tabla=&desde=&hasta=&pagina=&limite= → movimientos, del más nuevo al más viejo.

                     //  2.- accion: LOGIN, LOGIN_FALLIDO, LOGOUT, INSERT, UPDATE, DELETE.   tabla: citas, pacientes, consultas, cobros...

                                //  3.- desde / hasta → fechas YYYY-MM-DD en hora de México. Paginado de 50 en 50 (máximo 200).

                                   //  4.- La bitácora solo se lee: la API no puede editarla ni borrarla (REVOKE en la base).

router.get('/', async (req, res) => {
  const limite = Math.min(entero(req.query.limite) || 50, 200);
  const pagina = entero(req.query.pagina) || 1;
  const { rows } = await pool.query(
    `SELECT b.id, b.fecha, b.accion, b.tabla_afectada, b.registro_id, b.detalle, b.ip_origen,
            u.nombre AS usuario, u.email, r.nombre AS rol,
            COUNT(*) OVER() AS total
       FROM bitacora_auditoria b
       LEFT JOIN usuarios u ON u.id = b.usuario_id
       LEFT JOIN roles    r ON r.id = u.rol_id
      WHERE ($1::int  IS NULL OR b.usuario_id = $1)
        AND ($2::text IS NULL OR b.accion = $2)
        AND ($3::text IS NULL OR b.tabla_afectada = $3)
        AND ($4::date IS NULL OR (b.fecha AT TIME ZONE '${ZONA}')::date >= $4)
        AND ($5::date IS NULL OR (b.fecha AT TIME ZONE '${ZONA}')::date <= $5)
      ORDER BY b.fecha DESC, b.id DESC
      LIMIT $6 OFFSET $7`,
    [entero(req.query.usuario_id), texto(req.query.accion), texto(req.query.tabla),
     fecha(req.query.desde), fecha(req.query.hasta), limite, (pagina - 1) * limite]
  );
  res.json({
    total: rows.length ? Number(rows[0].total) : 0,
    pagina,
    limite,
    movimientos: rows.map(({ total, ...m }) => m),
  });
});


                                                                   // =======================
                                                                   // |  RESUMEN Y FILTROS  |
                                                                   // =======================


                                  //  1.- GET /resumen → lo de hoy: movimientos, logins, logins fallidos y usuarios distintos.

                                                   //  2.- GET /usuarios → lista de usuarios para el filtro.

router.get('/resumen', async (req, res) => {
  const { rows } = await pool.query(
    `SELECT COUNT(*)::int AS movimientos,
            COUNT(*) FILTER (WHERE accion = 'LOGIN')::int AS logins,
            COUNT(*) FILTER (WHERE accion = 'LOGIN_FALLIDO')::int AS fallidos,
            COUNT(DISTINCT usuario_id)::int AS usuarios
       FROM bitacora_auditoria
      WHERE (fecha AT TIME ZONE '${ZONA}')::date = (now() AT TIME ZONE '${ZONA}')::date`
  );
  res.json(rows[0]);
});

router.get('/usuarios', async (req, res) => {
  const { rows } = await pool.query(
    `SELECT u.id, u.nombre, r.nombre AS rol FROM usuarios u JOIN roles r ON r.id = u.rol_id ORDER BY u.nombre`
  );
  res.json(rows);
});


                                                                   // =======================
                                                                   // |  LOGS DEL SERVIDOR  |
                                                                   // =======================


                         //  1.- GET /servidor → últimas peticiones a la API y últimos errores (guardados en memoria por src/logs.js).

                             //  2.- Se vacían cuando se reinicia la API. Para el historial completo: docker compose logs backend.

router.get('/servidor', (req, res) => {
  res.json(logs.listar());
});

module.exports = router;
