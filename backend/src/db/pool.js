                                                             // ==================================
                                                             // |  CONEXIÓN A POSTGRESQL (POOL)  |
                                                             // ==================================


                        // ============================================================================================================
                        // |  Un "pool" mantiene varias conexiones abiertas y las reutiliza,así cada petición no tiene que abrir una  |
                        // |                conexión nueva, los datos salen de backend/.env (DB_HOST, DB_USER, etc.).                 |
                        // ============================================================================================================


const { Pool, types } = require('pg');


                                                                   // =======================
                                                                   // |  FORMATO DE FECHAS  |
                                                                   // =======================


                       //  1.- Las columnas DATE se devuelven tal cual ('2026-10-01'), sin convertirlas, a fecha con zona horaria (evita que salga un día antes o con hora rara).
                                                           

types.setTypeParser(1082, (valor) => valor);


                                                                     // ===================
                                                                     // |  CONFIGURACIÓN  |
                                                                     // ===================


const pool = new Pool({
  host: process.env.DB_HOST,                        // Database dentro del Docker.
  port: Number(process.env.DB_PORT) || 5432,
  database: process.env.DB_NAME,
  user: process.env.DB_USER,                        // salud_total_api  con mínimo privilegio.
  password: process.env.DB_PASSWORD,
});


                                                                   // ======================
                                                                   // |  CONEXIÓN PERDIDA  |
                                                                   // ======================


                     //  1.- Si una conexión inactiva se cae, se registra, el error en vez de tumbar toda la API. El pool abre una nueva sola.


pool.on('error', (err) => {
  console.error('Conexión a PostgreSQL perdida:', err.message);
});

module.exports = pool;
