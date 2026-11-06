                                                                 // ==========================
                                                                 // |  VALIDADOR DE MÉDICOS  |
                                                                 // ==========================


                                   //  1.- Reglas que deben cumplir los datos para registrar la ficha de un médico. Usa Zod.
                                                 //  2.- Uso: validar(crearMedicoSchema) (en routes/medicos.js)


const { z } = require('zod');


                                                                   // ======================
                                                                   // |  REGISTRAR MÉDICO  |
                                                                   // ======================


                //  1.- usuario_id → opcional: liga la ficha con un usuario de rol Médico (para que pueda iniciar sesión y registrar consultas).
                                                 //  2.- nombre_completo → obligatorio, de 1 a 150 caracteres.
                                                //  3.- cedula_profesional → obligatoria, de 1 a 30 caracteres.
                                                     //  4.- especialidad → opcional, máximo 80 caracteres.
                                          //  5.- comision_pct → opcional, de 0 a 100 (si no viene, la base pone 70).

const crearMedicoSchema = z.object({
  usuario_id: z.number().int().positive().optional(),
  nombre_completo: z.string().min(1).max(150),
  cedula_profesional: z.string().min(1).max(30),
  especialidad: z.string().max(80).optional(),
  comision_pct: z.number().min(0).max(100).optional(),
});

module.exports = { crearMedicoSchema };
