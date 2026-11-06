                                                                  // ========================
                                                                  // |  RUTAS DE CONSULTAS  |
                                                                  // ========================


                           //  1.- Rutas del expediente clínico: crear consultas, adjuntar estudios y emitir recetas. 
                           // 1.1Solo para Médicos y protegidas con RLS: cada médico solo ve y escribe en SUS consultas.
                           //  1.3.-Uso: app.use('/api/v1/consultas', consultasRoutes); (en server.js).


const express           = require('express');
const { autenticar }    = require('../middlewares/auth');
const { permitirRoles } = require('../middlewares/roles');
const { auditar }       = require('../middlewares/audit');
const { validar }       = require('../middlewares/validate');
const { crearConsultaSchema, crearEstudioSchema, crearRecetaSchema } = require('../validators/consultas');
const { conRLS }        = require('../db/rls');
const PDFDocument       = require('pdfkit');

const router = express.Router();
router.use(autenticar, auditar('consultas'));


                                                                    // ====================
                                                                    // |  CREAR CONSULTA  |
                                                                    // ====================


                                                                 //  1.- POST / → solo Médico.

                                        //  2.-  El medico_id sale de la tabla medicos (su ficha), NO del ID de usuario.

                                                 //  3.-  Si el usuario no tiene ficha de médico responde 403.

                                      //  4.- Guarda el ID de la consulta en res.locals para que la bitácora lo registre.

router.post('/', permitirRoles('medico'), validar(crearConsultaSchema), async (req, res, next) => {
  try {
    const { cita_id, paciente_id, sucursal_id, motivo, peso_kg, presion_arterial, talla_cm, diagnostico, tratamiento, notas } = req.body;

                                              //  conRLS le dice a PostgreSQL quién es el médico antes de insertar

    const consulta = await conRLS(req.usuario, async (db, medicoId) => {
      if (!medicoId) return null;
      const { rows } = await db.query(
        `INSERT INTO consultas(cita_id, paciente_id, medico_id, sucursal_id, motivo, peso_kg, presion_arterial, talla_cm, diagnostico, tratamiento, notas) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11) RETURNING *`, [cita_id, paciente_id, medicoId, sucursal_id, motivo, peso_kg, presion_arterial, talla_cm, diagnostico, tratamiento, notas]);

                             //  Si la consulta viene de una cita del mismo médico, la cita pasa a 'atendida' (misma transacción).

      if (cita_id) {
        await db.query(
          `UPDATE citas SET estado = 'atendida'
            WHERE id = $1 AND medico_id = $2 AND estado IN ('agendada', 'confirmada')`,
          [cita_id, medicoId]
        );
      }
      return rows[0];
    });

    if (!consulta) {
      return res.status(403).json({ error: 'Tu usuario no está registrado como médico.' });
    }
    res.locals.registroId = consulta.id;
    res.status(201).json(consulta);
  } catch (err) {
    next(err);
  }
});


                                                                   // ======================
                                                                   // |  ADJUNTAR ESTUDIO  |
                                                                   // ======================


                                                           //  1.-  POST /:id/estudios → solo Médico.

                                //  2.-  Primero revisa que la consulta exista y sea suya (RLS la oculta si es de otro médico).

                                                           //  3.-  Si no la encuentra responde 404.

router.post('/:id/estudios', permitirRoles('medico'), validar(crearEstudioSchema), async (req, res, next) => {
  try {
    const { id } = req.params;
    const { tipo, archivo_url } = req.body;

    const estudio = await conRLS(req.usuario, async (db) => {
      const { rowCount } = await db.query('SELECT 1 FROM consultas WHERE id = $1', [id]);
      if (!rowCount) return null;
      const { rows } = await db.query(
        `INSERT INTO estudios_adjuntos (consulta_id, tipo, archivo_url) VALUES ($1,$2,$3) RETURNING *`,
        [id, tipo, archivo_url]
      );
      return rows[0];
    });

    if (!estudio) return res.status(404).json({ error: 'Consulta no encontrada' });
    res.status(201).json(estudio);
  } catch (err) {
    next(err);
  }
});


                                                                     // ===================
                                                                     // |  EMITIR RECETA  |
                                                                     // ===================


                                                            //  1.- POST /:id/receta → solo Médico.

                                         //  2.- Igual que los estudios: solo en consultas propias, si no responde 404.

                              //  3.- Guarda en pdf_url la dirección de su PDF (GET /recetas/:id/pdf), el PDF se arma al pedirlo.

router.post('/:id/receta', permitirRoles('medico'), validar(crearRecetaSchema), async (req, res, next) => {
  try {
    const { id } = req.params;
    const { contenido } = req.body;

    const receta = await conRLS(req.usuario, async (db) => {
      const { rowCount } = await db.query('SELECT 1 FROM consultas WHERE id = $1', [id]);
      if (!rowCount) return null;
      const { rows } = await db.query(
        `INSERT INTO recetas (consulta_id, contenido) VALUES ($1,$2) RETURNING id`,
        [id, contenido]
      );
      const guardada = await db.query(
        `UPDATE recetas SET pdf_url = '/api/v1/consultas/recetas/' || id || '/pdf' WHERE id = $1 RETURNING *`,
        [rows[0].id]
      );
      return guardada.rows[0];
    });

    if (!receta) return res.status(404).json({ error: 'Consulta no encontrada' });

    res.status(201).json(receta);
  } catch (err) {
    next(err);
  }
});


                                                                   // ======================
                                                                   // |  PDF DE LA RECETA  |
                                                                   // ======================


                                                //  1.- GET /recetas/:id/pdf → Médico, Administrador y Director.

                                   //  2.- Con RLS: el Médico solo puede bajar recetas de SUS consultas; si no, responde 404.

                         //  3.- El PDF se arma en memoria con pdfkit y se manda directo (no se guarda ningún archivo en el servidor).

                                      //  4.- Cache-Control: no-store → el navegador no guarda copia (son datos médicos).

function edad(fechaNacimiento) {
  if (!fechaNacimiento) return null;
  const nac = new Date(`${fechaNacimiento}T12:00:00`);
  const hoy = new Date();
  let anios = hoy.getFullYear() - nac.getFullYear();
  if (hoy < new Date(hoy.getFullYear(), nac.getMonth(), nac.getDate())) anios--;
  return anios;
}

const fechaLarga = (f) => new Date(f).toLocaleDateString('es-MX', { timeZone: 'America/Mexico_City', day: 'numeric', month: 'long', year: 'numeric' });
const SEXO = { M: 'Masculino', F: 'Femenino', O: 'Otro' };

router.get('/recetas/:id/pdf', permitirRoles('medico', 'administrador', 'director'), async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id < 1) return res.status(400).json({ error: 'ID de receta inválido.' });

  const r = await conRLS(req.usuario, async (db) => {
    const { rows } = await db.query(
      `SELECT r.id, r.contenido, r.fecha_emision,
              c.peso_kg, c.talla_cm, c.presion_arterial, c.diagnostico,
              p.nombre_completo AS paciente, p.fecha_nacimiento, p.sexo,
              m.nombre_completo AS medico, m.cedula_profesional, m.especialidad,
              s.nombre AS sucursal, s.direccion, s.telefono
         FROM recetas r
         JOIN consultas  c ON c.id = r.consulta_id
         JOIN pacientes  p ON p.id = c.paciente_id
         JOIN medicos    m ON m.id = c.medico_id
         JOIN sucursales s ON s.id = c.sucursal_id
        WHERE r.id = $1`,
      [id]
    );
    return rows[0];
  });
  if (!r) return res.status(404).json({ error: 'Receta no encontrada.' });

  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `inline; filename="receta-${r.id}.pdf"`);
  res.setHeader('Cache-Control', 'no-store');

  const doc = new PDFDocument({ size: 'LETTER', margin: 50, info: { Title: `Receta ${r.id} · Salud Total`, Author: r.medico } });
  doc.pipe(res);
  const ancho = doc.page.width - 100;
  const linea = (y) => doc.moveTo(50, y).lineTo(50 + ancho, y).lineWidth(2).strokeColor('#000').stroke();

                                             //  Encabezado: barra negra con el nombre de la clínica y la sucursal.

  doc.rect(50, 50, ancho, 60).fill('#000');
  doc.fillColor('#fff').font('Helvetica-Bold').fontSize(22).text('SALUD TOTAL', 66, 64);
  doc.font('Helvetica').fontSize(9).text(`Sucursal ${r.sucursal}${r.direccion ? ' · ' + r.direccion : ''}${r.telefono ? ' · Tel. ' + r.telefono : ''}`, 66, 92, { width: ancho - 32 });
  doc.font('Helvetica-Bold').fontSize(10).text(`RECETA #${r.id}`, 50, 66, { width: ancho - 16, align: 'right' });

                                                                          //  Médico.

  doc.fillColor('#000').font('Helvetica-Bold').fontSize(13).text(r.medico, 50, 130);
  doc.font('Helvetica').fontSize(10).fillColor('#444')
    .text(`${r.especialidad || 'Médico'} · Cédula profesional ${r.cedula_profesional}`);
  linea(doc.y + 10);

                                                                     //  Paciente y signos.

  const años = edad(r.fecha_nacimiento);
  doc.moveDown(1.5).fillColor('#000').font('Helvetica-Bold').fontSize(9).text('PACIENTE', 50);
  doc.font('Helvetica').fontSize(12).text(r.paciente);
  doc.fontSize(10).fillColor('#444').text([
    años !== null ? `${años} años` : null,
    SEXO[r.sexo] || null,
    `Fecha: ${fechaLarga(r.fecha_emision)}`,
  ].filter(Boolean).join(' · '));

  const signos = [r.peso_kg && `Peso ${Number(r.peso_kg)} kg`, r.talla_cm && `Talla ${Number(r.talla_cm)} cm`, r.presion_arterial && `PA ${r.presion_arterial}`].filter(Boolean);
  if (signos.length) doc.text(signos.join(' · '));
  if (r.diagnostico) {
    doc.moveDown(0.8).fillColor('#000').font('Helvetica-Bold').fontSize(9).text('DIAGNÓSTICO');
    doc.font('Helvetica').fontSize(10).text(r.diagnostico, { width: ancho });
  }
  linea(doc.y + 10);

                                           //  Indicaciones (el texto de la receta, respetando los saltos de línea).

  doc.moveDown(1.5).fillColor('#000').font('Helvetica-Bold').fontSize(20).text('Rp.', 50);
  doc.moveDown(0.3).font('Helvetica').fontSize(12).text(r.contenido, { width: ancho, lineGap: 4 });

                                                                     //  Firma del médico.

  if (doc.y + 60 > doc.page.height - 190) doc.addPage();
  const y = doc.page.height - 190;
  const xFirma = 50 + ancho / 2 - 110;
  doc.moveTo(xFirma, y).lineTo(xFirma + 220, y).lineWidth(1).stroke();
  doc.font('Helvetica-Bold').fontSize(10).text(r.medico, xFirma, y + 6, { width: 220, align: 'center' });
  doc.font('Helvetica').fontSize(9).fillColor('#444').text(`Céd. Prof. ${r.cedula_profesional}`, xFirma, doc.y, { width: 220, align: 'center' });

  doc.end();
});

module.exports = router;
