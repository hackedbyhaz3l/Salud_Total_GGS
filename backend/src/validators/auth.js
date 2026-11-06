                                                              // ================================
                                                              // |  VALIDADOR DE AUTENTICACIÓN  |
                                                              // ================================


                                     //  Reglas que deben cumplir los datos del login antes de buscar al usuario. Usa Zod.
                                          //  Uso: loginSchema.safeParse(req.body); (en controllers/authController.js)


const { z } = require('zod');


                                                                         // ===========
                                                                         // |  LOGIN  |
                                                                         // ===========


                                                 //  1.- email    → obligatorio y con formato de correo válido.

                                                      //  2.- password → obligatoria, mínimo 8 caracteres.

                                 //  3.- Si algo no cumple, el login responde 400 "Datos inválidos" sin tocar la base de datos.

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8),
});

module.exports = { loginSchema };
