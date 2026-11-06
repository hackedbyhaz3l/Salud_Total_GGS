                                                                // ============================
                                                                // |  VALIDADOR DE PACIENTES  |
                                                                // ============================


                                          //  1.- Reglas que deben cumplir los datos para registrar un paciente. Usa Zod.
                                                 //  2.- Uso: validar(crearPacienteSchema) (en routes/pacientes.js)


const { z } = require('zod');


                                                                  // ========================
                                                                  // |  REGISTRAR PACIENTE  |
                                                                  // ========================


                                                  //  1.- nombre_completo → obligatorio, de 1 a 150 caracteres.

                                                //  2.- fecha_nacimiento → opcional, texto con formato YYYY-MM-DD.

                                         //  3.- sexo → opcional, solo puede ser: M (masculino), F (femenino) u O (otro).

                                                        //  4.- telefono → opcional, máximo 20 caracteres.

                                           //  5.- email → opcional, pero si viene debe tener formato de correo válido.

                                                       //  6.- direccion → opcional, máximo 200 caracteres.

const crearPacienteSchema = z.object({
  nombre_completo: z.string().min(1).max(150),
  fecha_nacimiento: z.string().optional(),
  sexo: z.enum(['M', 'F', 'O']).optional(),
  telefono: z.string().max(20).optional(),
  email: z.string().email().optional(),
  direccion: z.string().max(200).optional(),
});



                                                                    // =====================
                                                                    // |  EDITAR PACIENTE  |
                                                                    // =====================


                                  //  1.- Mismos campos que al registrar, pero TODOS opcionales: solo se cambia lo que venga.
                                                //  2.- Si no viene ningún campo responde 400 "Datos inválidos".

const editarPacienteSchema = crearPacienteSchema
  .partial()
  .refine((datos) => Object.keys(datos).length > 0, { message: 'Manda al menos un campo para editar' });

module.exports = { crearPacienteSchema, editarPacienteSchema };
