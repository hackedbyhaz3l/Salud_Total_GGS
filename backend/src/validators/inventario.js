                                                                // =============================
                                                                // |  VALIDADOR DE INVENTARIO  |
                                                                // =============================


                            //  1.- Reglas para el catálogo de insumos y para los movimientos (entrada, salida y traspaso). Usa Zod.

                     //  2.- Uso: validar(insumoSchema), validar(editarInsumoSchema) y validar(movimientoSchema) (en routes/inventario.js)


const { z } = require('zod');


                                                                        // ============
                                                                        // |  INSUMO  |
                                                                        // ============


                                                        //  1.- nombre → obligatorio, de 2 a 120 letras.

                                               //  2.- unidad_medida → opcional (pieza, caja, ml...), máximo 20.

                             //  3.- stock_minimo → entero de 0 en adelante. Si la existencia llega a este número, sale la alerta.

const insumoSchema = z.object({
  nombre: z.string().trim().min(2).max(120),
  unidad_medida: z.string().trim().max(20).optional(),
  stock_minimo: z.number().int().min(0).max(100000).default(0),
});

                                             //  - Editar: los mismos campos pero todos opcionales (al menos uno).

const editarInsumoSchema = insumoSchema.partial().refine((d) => Object.keys(d).length > 0, { message: 'No mandaste nada para cambiar.' });


                                                                      // ================
                                                                      // |  MOVIMIENTO  |
                                                                      // ================


                         //  1.- entrada → llega mercancía a una sucursal (sucursal_destino_id). Puede traer lote y fecha de caducidad.

                                          //  2.- salida → se usa o se tira algo de una sucursal (sucursal_origen_id).

                                         //  3.- traspaso → pasa de una sucursal a otra (origen y destino, distintos).

                                                              //  4.- cantidad → entero mayor a 0.

const fecha = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Fecha con formato YYYY-MM-DD');

const movimientoSchema = z.object({
  insumo_id: z.number().int().positive(),
  tipo: z.enum(['entrada', 'salida', 'traspaso']),
  cantidad: z.number().int().positive().max(100000),
  sucursal_origen_id: z.number().int().positive().optional(),
  sucursal_destino_id: z.number().int().positive().optional(),
  lote: z.string().trim().max(50).optional(),
  fecha_caducidad: fecha.optional(),
})
  .refine((d) => d.tipo !== 'entrada' || d.sucursal_destino_id, { message: 'La entrada necesita sucursal_destino_id.' })
  .refine((d) => d.tipo !== 'salida' || d.sucursal_origen_id, { message: 'La salida necesita sucursal_origen_id.' })
  .refine((d) => d.tipo !== 'traspaso' || (d.sucursal_origen_id && d.sucursal_destino_id && d.sucursal_origen_id !== d.sucursal_destino_id),
    { message: 'El traspaso necesita origen y destino distintos.' });

module.exports = { insumoSchema, editarInsumoSchema, movimientoSchema };
