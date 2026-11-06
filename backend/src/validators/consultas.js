                                                                // ============================
                                                                // |  VALIDADOR DE CONSULTAS  |
                                                                // ============================


                             // 1.- Reglas que deben cumplir los datos del expediente clínico: consultas, estudios y recetas. Usa Zod.

                                                 //  1.1.- Uso: validar(crearConsultaSchema) (en routes/consultas.js).


const { z } = require('zod');


                                                                    // ====================
                                                                    // |  CREAR CONSULTA  |
                                                                    // ====================


                                                //  1.- cita_id → opcional (puede haber consulta sin cita previa).

                                          //  2.- paciente_id, sucursal_id → obligatorios, números enteros mayores a 0.

                                                        //  3.- motivo → opcional, máximo 2000 caracteres.

                                                   //  4.- peso_kg, talla_cm → opcionales, números mayores a 0.

                                             //  5.- presion_arterial → opcional, máximo 10 caracteres (ej. 120/80).

                                      //  6.- diagnostico, tratamiento, notas → opcionales, máximo 4000 caracteres cada uno.

                                  //  7.- El medico_id NO se pide: lo pone el backend con la ficha del médico que inició sesión.

const crearConsultaSchema = z.object({
  cita_id: z.number().int().positive().optional(),
  paciente_id: z.number().int().positive(),
  sucursal_id: z.number().int().positive(),
  motivo: z.string().max(2000).optional(),
  peso_kg: z.number().positive().optional(),
  presion_arterial: z.string().max(10).optional(),
  talla_cm: z.number().positive().optional(),
  diagnostico: z.string().max(4000).optional(),
  tratamiento: z.string().max(4000).optional(),
  notas: z.string().max(4000).optional(),
});


                                                                   // ======================
                                                                   // |  ADJUNTAR ESTUDIO  |
                                                                   // ======================


                                             //  1.- tipo → opcional, máximo 50 caracteres (ej. laboratorio, radiografía).

                          //  2.-archivo_url → obligatorio, URL que empiece con https:// o http:// (bloquea javascript:, data:, etc.).

const crearEstudioSchema = z.object({
  tipo: z.string().max(50).optional(),
  archivo_url: z.string().max(300).url().refine((u) => /^https?:\/\//i.test(u), { message: 'Solo enlaces http(s).' }),
});


                                                                     // ===================
                                                                     // |  EMITIR RECETA  |
                                                                     // ===================


                                           //  1.- contenido → obligatorio, de 1 a 4000 caracteres (no puede ir vacío).

const crearRecetaSchema = z.object({
  contenido: z.string().min(1).max(4000),
});

module.exports = { crearConsultaSchema, crearEstudioSchema, crearRecetaSchema };
