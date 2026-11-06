                                                                  // ========================
                                                                  // |  VALIDADOR DE CITAS  |
                                                                  // ========================


                                             // 1.- 0 Reglas que deben cumplir los datos para agendar una cita. Usa Zod.

                                       //  2.- Uso: crearCitaSchema.safeParse(req.body); (en controllers/citasController.js).


const { z } = require('zod');


                                                                      // ================
                                                                      // |  CREAR CITA  |
                                                                      // ================


                                    //  1.- paciente_id, medico_id, sucursal_id → obligatorios, números enteros mayores a 0.

                                       //  2.- fecha → obligatoria, texto con formato YYYY-MM-DD (ej. 2026-10-01).

                                            //  3.- hora_inicio → obligatoria, texto con formato HH:MM (ej. 10:00).

                             //  4.- hora_fin → obligatoria, texto con formato HH:MM. La base de datos revisa que sea mayor que hora_inicio.

                            //  5.- Que el paciente y el médico existan, y que el horario esté libre, lo revisa la base de datos (400 o 409).

const crearCitaSchema = z.object({
  paciente_id: z.number().int().positive(),
  medico_id: z.number().int().positive(),
  sucursal_id: z.number().int().positive(),
  fecha: z.string(), // YYYY-MM-DD
  hora_inicio: z.string(), // HH:MM
  hora_fin: z.string(),
});

module.exports = { crearCitaSchema };
