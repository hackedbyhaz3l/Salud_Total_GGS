                                                                  // =========================
                                                                  // |  VALIDADOR DE COBROS  |
                                                                  // =========================


                      //  1.- Reglas que deben cumplir los datos para registrar un cobro, sus formas de pago y el corte de caja. Usa Zod.

                                      //  2.- Uso: validar(crearCobroSchema) y validar(corteSchema) (en routes/cobros.js)


const { z } = require('zod');


                                                                         // ==========
                                                                         // |  PAGO  |
                                                                         // ==========


                                                               //  1.-Cada pago del cobro lleva:

                               //  1.1.- forma_pago → solo puede ser: efectivo, tarjeta_credito, tarjeta_debito o transferencia.

                                                           //  1.2.- monto → obligatorio, mayor a 0.

const pagoSchema = z.object({
  forma_pago: z.enum(['efectivo', 'tarjeta_credito', 'tarjeta_debito', 'transferencia']),
  monto: z.number().positive().max(1000000),
});


                                                                   // ======================
                                                                   // |  SERVICIO COBRADO  |
                                                                   // ======================


                           //  1.- servicio_id → del catálogo de servicios. El precio NO se manda: lo pone el backend desde la base.

                                                    //  2.- cantidad → entero de 1 a 99 (si no viene, es 1).

const servicioSchema = z.object({
  servicio_id: z.number().int().positive(),
  cantidad: z.number().int().positive().max(99).default(1),
});


                                                                      // =================
                                                                      // |  CREAR COBRO  |
                                                                      // =================


                                  //  1.- consulta_id → opcional. Si viene, el paciente y la sucursal se toman de la consulta.

                                               //  2.- Sin consulta → paciente_id y sucursal_id son obligatorios.

                            //  3.- servicios → lista del catálogo; con ella el backend calcula el total. Si no viene, se usa total.

                               //  4.- pagos → de 1 a 5 formas de pago. La suma tiene que ser igual al total (lo revisa la ruta).

                                      //  5.-El cajero_id NO se pide: lo pone el backend con el usuario que inició sesión.

const crearCobroSchema = z.object({
  consulta_id: z.number().int().positive().optional(),
  paciente_id: z.number().int().positive().optional(),
  sucursal_id: z.number().int().positive().optional(),
  total: z.number().nonnegative().max(1000000).optional(),
  servicios: z.array(servicioSchema).min(1).max(30).optional(),
  pagos: z.array(pagoSchema).min(1).max(5),
})
  .refine((d) => d.consulta_id || (d.paciente_id && d.sucursal_id), { message: 'Sin consulta se necesitan paciente_id y sucursal_id.' })
  .refine((d) => d.servicios || d.total !== undefined, { message: 'Manda los servicios o el total.' });


                                                                     // ===================
                                                                     // |  CORTE DE CAJA  |
                                                                     // ===================


                                                          //  1.- sucursal_id → la caja que se cierra.

                                                   //  2.- turno → opcional: matutino, vespertino o nocturno.

                                          //  3.- monto_fisico → el efectivo que el cajero contó en la caja (0 o más).

                                      //  4.- monto_sistema NO se pide: lo calcula el backend con los cobros en efectivo.

const corteSchema = z.object({
  sucursal_id: z.number().int().positive(),
  turno: z.enum(['matutino', 'vespertino', 'nocturno']).optional(),
  monto_fisico: z.number().nonnegative().max(10000000),
});

module.exports = { crearCobroSchema, corteSchema };
