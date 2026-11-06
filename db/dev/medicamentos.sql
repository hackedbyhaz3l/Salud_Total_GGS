                                                                -- =============================
                                                                --  |  MEDICAMENTOS DE PRUEBA  |
                                                                -- =============================


                                 --  1.- Da de alta 32 medicamentos comunes de clínica y les pone stock en la sucursal Centro.

                                         --  2.- Un medicamento por línea. Si ya existe (mismo nombre), no lo duplica.

                                                  --  3.- Solo para local (esta carpeta no se sube a GitHub).



                                                               -- ===============================
                                                               --  |  CATÁLOGO DE MEDICAMENTOS  |
                                                               -- ===============================


                           --  1.- Nombre, unidad de medida y stock mínimo (cuando la existencia llega a este número, sale la alerta).

                                                             --  - Analgésicos y antiinflamatorios.

INSERT INTO insumos (nombre, unidad_medida, stock_minimo) SELECT 'Paracetamol 500 mg', 'Caja', 10 WHERE NOT EXISTS (SELECT 1 FROM insumos WHERE nombre = 'Paracetamol 500 mg');
INSERT INTO insumos (nombre, unidad_medida, stock_minimo) SELECT 'Ibuprofeno 400 mg', 'Caja', 10 WHERE NOT EXISTS (SELECT 1 FROM insumos WHERE nombre = 'Ibuprofeno 400 mg');
INSERT INTO insumos (nombre, unidad_medida, stock_minimo) SELECT 'Naproxeno 250 mg', 'Caja', 10 WHERE NOT EXISTS (SELECT 1 FROM insumos WHERE nombre = 'Naproxeno 250 mg');
INSERT INTO insumos (nombre, unidad_medida, stock_minimo) SELECT 'Diclofenaco 100 mg', 'Caja', 10 WHERE NOT EXISTS (SELECT 1 FROM insumos WHERE nombre = 'Diclofenaco 100 mg');
INSERT INTO insumos (nombre, unidad_medida, stock_minimo) SELECT 'Ketorolaco 10 mg', 'Caja', 10 WHERE NOT EXISTS (SELECT 1 FROM insumos WHERE nombre = 'Ketorolaco 10 mg');
INSERT INTO insumos (nombre, unidad_medida, stock_minimo) SELECT 'Metamizol 500 mg', 'Caja', 10 WHERE NOT EXISTS (SELECT 1 FROM insumos WHERE nombre = 'Metamizol 500 mg');



                                                                       --  - Antibióticos.

INSERT INTO insumos (nombre, unidad_medida, stock_minimo) SELECT 'Amoxicilina 500 mg', 'Caja', 10 WHERE NOT EXISTS (SELECT 1 FROM insumos WHERE nombre = 'Amoxicilina 500 mg');
INSERT INTO insumos (nombre, unidad_medida, stock_minimo) SELECT 'Amoxicilina/Ácido clavulánico 875/125 mg', 'Caja', 5 WHERE NOT EXISTS (SELECT 1 FROM insumos WHERE nombre = 'Amoxicilina/Ácido clavulánico 875/125 mg');
INSERT INTO insumos (nombre, unidad_medida, stock_minimo) SELECT 'Azitromicina 500 mg', 'Caja', 5 WHERE NOT EXISTS (SELECT 1 FROM insumos WHERE nombre = 'Azitromicina 500 mg');
INSERT INTO insumos (nombre, unidad_medida, stock_minimo) SELECT 'Ciprofloxacino 500 mg', 'Caja', 5 WHERE NOT EXISTS (SELECT 1 FROM insumos WHERE nombre = 'Ciprofloxacino 500 mg');
INSERT INTO insumos (nombre, unidad_medida, stock_minimo) SELECT 'Cefalexina 500 mg', 'Caja', 5 WHERE NOT EXISTS (SELECT 1 FROM insumos WHERE nombre = 'Cefalexina 500 mg');
INSERT INTO insumos (nombre, unidad_medida, stock_minimo) SELECT 'Trimetoprima/Sulfametoxazol 160/800 mg', 'Caja', 5 WHERE NOT EXISTS (SELECT 1 FROM insumos WHERE nombre = 'Trimetoprima/Sulfametoxazol 160/800 mg');
INSERT INTO insumos (nombre, unidad_medida, stock_minimo) SELECT 'Metronidazol 500 mg', 'Caja', 5 WHERE NOT EXISTS (SELECT 1 FROM insumos WHERE nombre = 'Metronidazol 500 mg');



                                                                    --  - Gastrointestinales.

INSERT INTO insumos (nombre, unidad_medida, stock_minimo) SELECT 'Omeprazol 20 mg', 'Caja', 10 WHERE NOT EXISTS (SELECT 1 FROM insumos WHERE nombre = 'Omeprazol 20 mg');
INSERT INTO insumos (nombre, unidad_medida, stock_minimo) SELECT 'Butilhioscina 10 mg', 'Caja', 10 WHERE NOT EXISTS (SELECT 1 FROM insumos WHERE nombre = 'Butilhioscina 10 mg');
INSERT INTO insumos (nombre, unidad_medida, stock_minimo) SELECT 'Loperamida 2 mg', 'Caja', 5 WHERE NOT EXISTS (SELECT 1 FROM insumos WHERE nombre = 'Loperamida 2 mg');
INSERT INTO insumos (nombre, unidad_medida, stock_minimo) SELECT 'Suero oral', 'Sobre', 30 WHERE NOT EXISTS (SELECT 1 FROM insumos WHERE nombre = 'Suero oral');



                                                              --  - Antialérgicos y respiratorios.

INSERT INTO insumos (nombre, unidad_medida, stock_minimo) SELECT 'Loratadina 10 mg', 'Caja', 10 WHERE NOT EXISTS (SELECT 1 FROM insumos WHERE nombre = 'Loratadina 10 mg');
INSERT INTO insumos (nombre, unidad_medida, stock_minimo) SELECT 'Cetirizina 10 mg', 'Caja', 10 WHERE NOT EXISTS (SELECT 1 FROM insumos WHERE nombre = 'Cetirizina 10 mg');
INSERT INTO insumos (nombre, unidad_medida, stock_minimo) SELECT 'Salbutamol inhalador 100 mcg', 'Pieza', 5 WHERE NOT EXISTS (SELECT 1 FROM insumos WHERE nombre = 'Salbutamol inhalador 100 mcg');
INSERT INTO insumos (nombre, unidad_medida, stock_minimo) SELECT 'Ambroxol jarabe 15 mg/5 ml', 'Frasco', 5 WHERE NOT EXISTS (SELECT 1 FROM insumos WHERE nombre = 'Ambroxol jarabe 15 mg/5 ml');



                                                              --  - Crónicos (presión y diabetes).

INSERT INTO insumos (nombre, unidad_medida, stock_minimo) SELECT 'Losartán 50 mg', 'Caja', 10 WHERE NOT EXISTS (SELECT 1 FROM insumos WHERE nombre = 'Losartán 50 mg');
INSERT INTO insumos (nombre, unidad_medida, stock_minimo) SELECT 'Enalapril 10 mg', 'Caja', 10 WHERE NOT EXISTS (SELECT 1 FROM insumos WHERE nombre = 'Enalapril 10 mg');
INSERT INTO insumos (nombre, unidad_medida, stock_minimo) SELECT 'Amlodipino 5 mg', 'Caja', 10 WHERE NOT EXISTS (SELECT 1 FROM insumos WHERE nombre = 'Amlodipino 5 mg');
INSERT INTO insumos (nombre, unidad_medida, stock_minimo) SELECT 'Metformina 850 mg', 'Caja', 10 WHERE NOT EXISTS (SELECT 1 FROM insumos WHERE nombre = 'Metformina 850 mg');



                                                                  --  - Pediátricos y tópicos.

INSERT INTO insumos (nombre, unidad_medida, stock_minimo) SELECT 'Paracetamol jarabe 120 mg/5 ml', 'Frasco', 5 WHERE NOT EXISTS (SELECT 1 FROM insumos WHERE nombre = 'Paracetamol jarabe 120 mg/5 ml');
INSERT INTO insumos (nombre, unidad_medida, stock_minimo) SELECT 'Clotrimazol crema 1%', 'Tubo', 5 WHERE NOT EXISTS (SELECT 1 FROM insumos WHERE nombre = 'Clotrimazol crema 1%');



                                                                 --  - Inyectables y soluciones.

INSERT INTO insumos (nombre, unidad_medida, stock_minimo) SELECT 'Dexametasona 8 mg/2 ml', 'Ampolleta', 10 WHERE NOT EXISTS (SELECT 1 FROM insumos WHERE nombre = 'Dexametasona 8 mg/2 ml');
INSERT INTO insumos (nombre, unidad_medida, stock_minimo) SELECT 'Ketorolaco 30 mg/1 ml', 'Ampolleta', 10 WHERE NOT EXISTS (SELECT 1 FROM insumos WHERE nombre = 'Ketorolaco 30 mg/1 ml');
INSERT INTO insumos (nombre, unidad_medida, stock_minimo) SELECT 'Diclofenaco 75 mg/3 ml', 'Ampolleta', 10 WHERE NOT EXISTS (SELECT 1 FROM insumos WHERE nombre = 'Diclofenaco 75 mg/3 ml');
INSERT INTO insumos (nombre, unidad_medida, stock_minimo) SELECT 'Ceftriaxona 1 g', 'Frasco ámpula', 5 WHERE NOT EXISTS (SELECT 1 FROM insumos WHERE nombre = 'Ceftriaxona 1 g');
INSERT INTO insumos (nombre, unidad_medida, stock_minimo) SELECT 'Solución salina 0.9% 1000 ml', 'Bolsa', 10 WHERE NOT EXISTS (SELECT 1 FROM insumos WHERE nombre = 'Solución salina 0.9% 1000 ml');



                                                                    -- ====================
                                                                    --  |  STOCK INICIAL  |
                                                                    -- ====================


                     --  1.- A cada insumo sin lotes le pone 3 veces su mínimo en la sucursal Centro (id 1), con caducidad dentro de 1 año.

                                                 --  2.- Lote: LOTE-001, LOTE-002... (según el id del insumo).

INSERT INTO lotes_insumo (insumo_id, sucursal_id, lote, cantidad, fecha_caducidad) SELECT i.id, 1, 'LOTE-' || LPAD(i.id::text, 3, '0'), i.stock_minimo * 3, CURRENT_DATE + 365 FROM insumos i WHERE NOT EXISTS (SELECT 1 FROM lotes_insumo l WHERE l.insumo_id = i.id);



                                                                      -- ================
                                                                      --  |  COMPROBAR  |
                                                                      -- ================

                                                        --  -1.- Cuántos insumos hay en la base de Docker.

SELECT COUNT(*) AS insumos_en_docker FROM insumos;
