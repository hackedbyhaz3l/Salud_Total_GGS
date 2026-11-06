                                                               // ==============================
                                                               // |  MIDDLEWARE DE VALIDACIÓN  |
                                                               // ==============================


                        //  1.- Revisa que el body de la petición cumpla un esquema de Zod, (carpeta validators/) ANTES de llegar a la ruta.

                                                                 //  2.- Uso en una ruta:

                                                    //  3.- router.post('/', validar(crearPacienteSchema), ...)

                                                                        // =============
                                                                        // |  VALIDAR  |
                                                                        // =============


                                            //  1.- Si los datos no cumplen → 400 con el detalle de qué campo falló.

                          //  2.- Si cumplen → req.body se reemplaza por los datos validados y cualquier campo extra que no esté en el esquema se descarta.
                                                                 

function validar(schema) {
  return (req, res, next) => {
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: 'Datos inválidos', detalle: parsed.error.flatten() });
    }
    req.body = parsed.data; 
    next();
  };
}

module.exports = { validar };
