                                                                    // =====================
                                                                    // |  RUTAS DEL PANEL  |
                                                                    // =====================


                          //  Indicadores para Director y Administrador: citas, consultas, ingresos, médicos, sucursales e inventario.
                                                 //  Uso: app.use('/api/v1/panel', panelRoutes); (en server.js)


const express           = require('express');
const { autenticar }    = require('../middlewares/auth');
const { permitirRoles } = require('../middlewares/roles');
const pool              = require('../db/pool');
const { conRLS }        = require('../db/rls');

const router = express.Router();
router.use(autenticar, permitirRoles('director', 'administrador'));


                                                                   // ======================
                                                                   // |  FECHAS Y FILTROS  |
                                                                   // ======================


                                         //  1.- Todo se calcula en hora de México (HOY y MES = inicio del mes actual).

                                            //  2.- ?sucursal_id=1 → filtra todo a esa sucursal; sin él, son todas.

                              //  3.- Las consultas se leen con conRLS: Director y Administrador ven todas por la política de RLS.

const ZONA = 'America/Mexico_City';
const HOY  = `(now() AT TIME ZONE '${ZONA}')::date`;
const MES  = `date_trunc('month', now() AT TIME ZONE '${ZONA}')::date`;
const DIA  = (col) => `(${col} AT TIME ZONE '${ZONA}')::date`;

const sucursalDe = (req) => (Number.isInteger(Number(req.query.sucursal_id)) && Number(req.query.sucursal_id) > 0 ? Number(req.query.sucursal_id) : null);


                                                                   // =======================
                                                                   // |  RESUMEN DEL PANEL  |
                                                                   // =======================


                                            //  1.- GET /resumen?sucursal_id= → todo el panel en una sola respuesta:

                                     //  1.1.- hoy → citas por estado, consultas, ingresos y consultas pendientes de cobro.

                             //  1.2.- mes → ingresos, cobros, ticket promedio, consultas, pacientes nuevos y diferencia de cortes.

                                         //  1.3.- ingresos_diarios → últimos 30 días (los días sin cobros salen en 0).

                                        //  1.4.- por_sucursal, formas_pago, especialidades y medicos → del mes actual.

                           //  2.- Comisión del médico = ingresos de sus consultas × su comision_pct (es estimada, no se paga aquí).

router.get('/resumen', async (req, res) => {
  const suc = sucursalDe(req);

  const datos = await conRLS(req.usuario, async (db) => {
    const q = async (sql, params = [suc]) => (await db.query(sql, params)).rows;

    const [citas] = await q(
      `SELECT COUNT(*)::int AS total,
              COUNT(*) FILTER (WHERE estado IN ('agendada','confirmada'))::int AS pendientes,
              COUNT(*) FILTER (WHERE estado = 'atendida')::int  AS atendidas,
              COUNT(*) FILTER (WHERE estado = 'cancelada')::int AS canceladas
         FROM citas WHERE fecha = ${HOY} AND ($1::int IS NULL OR sucursal_id = $1)`);

    const [consultas] = await q(
      `SELECT COUNT(*) FILTER (WHERE ${DIA('fecha')} = ${HOY})::int AS hoy,
              COUNT(*) FILTER (WHERE ${DIA('fecha')} >= ${MES})::int AS mes
         FROM consultas WHERE ($1::int IS NULL OR sucursal_id = $1)`);

    const [cobros] = await q(
      `SELECT COALESCE(SUM(total) FILTER (WHERE ${DIA('fecha')} = ${HOY}), 0)  AS ingresos_hoy,
              COALESCE(SUM(total) FILTER (WHERE ${DIA('fecha')} >= ${MES}), 0) AS ingresos_mes,
              COUNT(*) FILTER (WHERE ${DIA('fecha')} >= ${MES})::int           AS cobros_mes
         FROM cobros WHERE ($1::int IS NULL OR sucursal_id = $1)`);

    const [porCobrar] = await q(
      `SELECT COUNT(*)::int AS total FROM consultas_por_cobrar(${HOY}) WHERE ($1::int IS NULL OR sucursal_id = $1)`);

    const [pacientes] = await q(`SELECT COUNT(*)::int AS nuevos FROM pacientes WHERE ${DIA('creado_en')} >= ${MES}`, []);

    const [cortes] = await q(
      `SELECT COALESCE(SUM(diferencia), 0) AS diferencia, COUNT(*)::int AS total
         FROM cortes_caja WHERE fecha >= ${MES} AND ($1::int IS NULL OR sucursal_id = $1)`);

    const ingresosDiarios = await q(
      `SELECT d::date AS dia, COALESCE(SUM(co.total), 0) AS total
         FROM generate_series(${HOY} - 29, ${HOY}, interval '1 day') AS d
         LEFT JOIN cobros co ON ${DIA('co.fecha')} = d::date AND ($1::int IS NULL OR co.sucursal_id = $1)
        GROUP BY d ORDER BY d`);

    const porSucursal = await q(
      `SELECT s.id, s.nombre, COALESCE(SUM(co.total), 0) AS total, COUNT(co.id)::int AS cobros
         FROM sucursales s
         LEFT JOIN cobros co ON co.sucursal_id = s.id AND ${DIA('co.fecha')} >= ${MES}
        WHERE s.activa
        GROUP BY s.id ORDER BY total DESC, s.nombre`, []);

    const formasPago = await q(
      `SELECT pg.forma_pago, SUM(pg.monto) AS total
         FROM pagos pg JOIN cobros co ON co.id = pg.cobro_id
        WHERE ${DIA('co.fecha')} >= ${MES} AND ($1::int IS NULL OR co.sucursal_id = $1)
        GROUP BY pg.forma_pago ORDER BY total DESC`);

    const especialidades = await q(
      `SELECT COALESCE(m.especialidad, 'Sin especialidad') AS especialidad, COUNT(*)::int AS consultas
         FROM consultas c JOIN medicos m ON m.id = c.medico_id
        WHERE ${DIA('c.fecha')} >= ${MES} AND ($1::int IS NULL OR c.sucursal_id = $1)
        GROUP BY 1 ORDER BY consultas DESC`);

    const medicos = await q(
      `SELECT m.nombre_completo AS medico, m.especialidad, m.comision_pct,
              COUNT(DISTINCT c.id)::int AS consultas,
              COALESCE(SUM(co.total), 0) AS ingresos,
              ROUND(COALESCE(SUM(co.total), 0) * m.comision_pct / 100, 2) AS comision
         FROM consultas c
         JOIN medicos m ON m.id = c.medico_id
         LEFT JOIN cobros co ON co.consulta_id = c.id
        WHERE ${DIA('c.fecha')} >= ${MES} AND ($1::int IS NULL OR c.sucursal_id = $1)
        GROUP BY m.id ORDER BY ingresos DESC, consultas DESC`);

    return { citas, consultas, cobros, porCobrar, pacientes, cortes, ingresosDiarios, porSucursal, formasPago, especialidades, medicos };
  });

  const ingresosMes = Number(datos.cobros.ingresos_mes);
  res.json({
    hoy: {
      citas: datos.citas,
      consultas: datos.consultas.hoy,
      ingresos: Number(datos.cobros.ingresos_hoy),
      por_cobrar: datos.porCobrar.total,
    },
    mes: {
      ingresos: ingresosMes,
      cobros: datos.cobros.cobros_mes,
      ticket_promedio: datos.cobros.cobros_mes ? Math.round((ingresosMes / datos.cobros.cobros_mes) * 100) / 100 : 0,
      consultas: datos.consultas.mes,
      pacientes_nuevos: datos.pacientes.nuevos,
      cortes: datos.cortes.total,
      diferencia_cortes: Number(datos.cortes.diferencia),
    },
    ingresos_diarios: datos.ingresosDiarios.map((r) => ({ dia: r.dia, total: Number(r.total) })),
    por_sucursal: datos.porSucursal.map((r) => ({ ...r, total: Number(r.total) })),
    formas_pago: datos.formasPago.map((r) => ({ ...r, total: Number(r.total) })),
    especialidades: datos.especialidades,
    medicos: datos.medicos.map((r) => ({ ...r, ingresos: Number(r.ingresos), comision: Number(r.comision), comision_pct: Number(r.comision_pct) })),
  });
});


                                                                  // ========================
                                                                  // |  INVENTARIO CRÍTICO  |
                                                                  // ========================


                      //  1.- GET /inventario-critico?sucursal_id= → insumos con existencia igual o menor a su stock mínimo, por sucursal.

                                              //  2.- También avisa de lotes que caducan en los próximos 30 días.

                                                     //  3.- No usa consultas, por eso no necesita conRLS.

router.get('/inventario-critico', async (req, res) => {
  const suc = sucursalDe(req);
  const bajo = await pool.query(
    `SELECT i.nombre, i.unidad_medida, i.stock_minimo, s.nombre AS sucursal, COALESCE(SUM(l.cantidad), 0)::int AS existencia
       FROM insumos i
       CROSS JOIN sucursales s
       LEFT JOIN lotes_insumo l ON l.insumo_id = i.id AND l.sucursal_id = s.id
      WHERE s.activa AND ($1::int IS NULL OR s.id = $1)
      GROUP BY i.id, s.id
     HAVING COALESCE(SUM(l.cantidad), 0) <= i.stock_minimo
      ORDER BY existencia, i.nombre`, [suc]);
  const caducan = await pool.query(
    `SELECT i.nombre, l.lote, l.cantidad, l.fecha_caducidad, s.nombre AS sucursal
       FROM lotes_insumo l
       JOIN insumos i    ON i.id = l.insumo_id
       JOIN sucursales s ON s.id = l.sucursal_id
      WHERE l.cantidad > 0 AND l.fecha_caducidad <= ${HOY} + 30 AND ($1::int IS NULL OR s.id = $1)
      ORDER BY l.fecha_caducidad`, [suc]);
  res.json({ stock_bajo: bajo.rows, por_caducar: caducan.rows });
});

module.exports = router;
