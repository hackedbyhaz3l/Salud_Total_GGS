                                                        -- ============================================
                                                        --  |  INSUMOS DE PRUEBA (BASE YA EXISTENTE)  |
                                                        -- ============================================


                                      --  1.- Los mismos 4 insumos de 03_dev_seed.sql, para una base que ya estaba creada.

                                         --  2.- Si un insumo ya existe (mismo nombre) no lo duplica, ojo solo para local.

INSERT INTO insumos (nombre, unidad_medida, stock_minimo) SELECT 'Paracetamol 500 mg', 'Caja', 10 WHERE NOT EXISTS (SELECT 1 FROM insumos WHERE nombre = 'Paracetamol 500 mg');
INSERT INTO insumos (nombre, unidad_medida, stock_minimo) SELECT 'Gasas estériles', 'Paquete', 20 WHERE NOT EXISTS (SELECT 1 FROM insumos WHERE nombre = 'Gasas estériles');
INSERT INTO insumos (nombre, unidad_medida, stock_minimo) SELECT 'Jeringas 5 ml', 'Pieza', 50 WHERE NOT EXISTS (SELECT 1 FROM insumos WHERE nombre = 'Jeringas 5 ml');
INSERT INTO insumos (nombre, unidad_medida, stock_minimo) SELECT 'Alcohol 70%', 'Litro', 5 WHERE NOT EXISTS (SELECT 1 FROM insumos WHERE nombre = 'Alcohol 70%');

INSERT INTO lotes_insumo (insumo_id, sucursal_id, lote, cantidad, fecha_caducidad) SELECT i.id, 1, 'PAR-01', 30, CURRENT_DATE + 20 FROM insumos i WHERE i.nombre = 'Paracetamol 500 mg' AND NOT EXISTS (SELECT 1 FROM lotes_insumo l WHERE l.insumo_id = i.id AND l.lote = 'PAR-01');
INSERT INTO lotes_insumo (insumo_id, sucursal_id, lote, cantidad, fecha_caducidad) SELECT i.id, 1, 'GAS-01', 12, CURRENT_DATE + 400 FROM insumos i WHERE i.nombre = 'Gasas estériles' AND NOT EXISTS (SELECT 1 FROM lotes_insumo l WHERE l.insumo_id = i.id AND l.lote = 'GAS-01');
INSERT INTO lotes_insumo (insumo_id, sucursal_id, lote, cantidad, fecha_caducidad) SELECT i.id, 1, 'JER-01', 200, CURRENT_DATE + 700 FROM insumos i WHERE i.nombre = 'Jeringas 5 ml' AND NOT EXISTS (SELECT 1 FROM lotes_insumo l WHERE l.insumo_id = i.id AND l.lote = 'JER-01');
INSERT INTO lotes_insumo (insumo_id, sucursal_id, lote, cantidad, fecha_caducidad) SELECT i.id, 1, 'ALC-01', 8, CURRENT_DATE + 365 FROM insumos i WHERE i.nombre = 'Alcohol 70%' AND NOT EXISTS (SELECT 1 FROM lotes_insumo l WHERE l.insumo_id = i.id AND l.lote = 'ALC-01');

SELECT nombre, stock_minimo FROM insumos ORDER BY nombre;
