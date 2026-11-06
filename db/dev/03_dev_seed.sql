                                                            -- ====================================
                                                            --  |  DATOS DE PRUEBA (SOLO LOCAL)  |
                                                            -- ====================================


                               --  1.- Crea el usuario de la API y datos para probar el sistema en tu compu. NO se usa en producción.

                                     --  Uso: Docker lo ejecuta solo la primera vez (lo carga docker-compose.override.yml).




                                                                  -- =========================
                                                                  --  |  USUARIO DE LA API  |
                                                                  -- =========================


                           --  1.- salud_total_api → usuario con el que se conecta el backend (DB_USER / DB_PASSWORD de backend/.env).

                                               --  2.- Su contraseña debe ser IGUAL a DB_PASSWORD de backend/.env.

                                 --  3.- Puede leer, crear, editar y borrar en todas las tablas, y usar las secuencias (SERIAL).

                                            --  4.- En la bitácora solo puede insertar y leer: nunca editar ni borrar.

CREATE ROLE salud_total_api LOGIN PASSWORD 'salud_total_api_dev';
GRANT CONNECT ON DATABASE salud_total TO salud_total_api;
GRANT USAGE ON SCHEMA public TO salud_total_api;
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO salud_total_api;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO salud_total_api;
REVOKE UPDATE, DELETE ON bitacora_auditoria FROM salud_total_api;


                                                                 -- ==========================
                                                                 --  |  USUARIOS DE PRUEBA  |
                                                                 -- ==========================


                                                      --  1.- Uno por cada rol, todos en la sucursal Centro.

                                             --  2.- Contraseña de todos: SaludTotal2026 (guardada como hash bcrypt).

INSERT INTO usuarios (nombre, email, password_hash, rol_id, sucursal_id) SELECT 'Director General', 'director@saludtotal.com', '$2b$12$Vvp3SoxbtJ78q9utbR9eCeFpbmT0/jv2EM7R.Su4q1pWhcEZAbeCy', id, 1 FROM roles WHERE nombre = 'director';
INSERT INTO usuarios (nombre, email, password_hash, rol_id, sucursal_id) SELECT 'Administrador', 'admin@saludtotal.com', '$2b$12$Vvp3SoxbtJ78q9utbR9eCeFpbmT0/jv2EM7R.Su4q1pWhcEZAbeCy', id, 1 FROM roles WHERE nombre = 'administrador';
INSERT INTO usuarios (nombre, email, password_hash, rol_id, sucursal_id) SELECT 'Dra. López', 'medico@saludtotal.com', '$2b$12$Vvp3SoxbtJ78q9utbR9eCeFpbmT0/jv2EM7R.Su4q1pWhcEZAbeCy', id, 1 FROM roles WHERE nombre = 'medico';
INSERT INTO usuarios (nombre, email, password_hash, rol_id, sucursal_id) SELECT 'Recepción Centro', 'recepcion@saludtotal.com', '$2b$12$Vvp3SoxbtJ78q9utbR9eCeFpbmT0/jv2EM7R.Su4q1pWhcEZAbeCy', id, 1 FROM roles WHERE nombre = 'recepcion';
INSERT INTO usuarios (nombre, email, password_hash, rol_id, sucursal_id) SELECT 'Caja Centro', 'cajero@saludtotal.com', '$2b$12$Vvp3SoxbtJ78q9utbR9eCeFpbmT0/jv2EM7R.Su4q1pWhcEZAbeCy', id, 1 FROM roles WHERE nombre = 'cajero';


                                                                   -- =======================
                                                                   --  |  FICHA DE MÉDICO  |
                                                                   -- =======================


                                              --  1.-  Liga a la Dra. Ana López con su usuario medico@saludtotal.com.

                                                   --  2.- Sin esta ficha no podría registrar consultas (RLS).

INSERT INTO medicos (usuario_id, nombre_completo, cedula_profesional, especialidad) SELECT id, 'Dra. Ana López', '12345678', 'Medicina general' FROM usuarios WHERE email = 'medico@saludtotal.com';


                                                                 -- ==========================
                                                                 --  |  PACIENTE DE PRUEBA  |
                                                                 -- ==========================


                                             --  1.- Juan Pérez García (ID 1), para probar citas, consultas y cobros.

INSERT INTO pacientes (nombre_completo, fecha_nacimiento, sexo, telefono) VALUES ('Juan Pérez García', '1990-05-14', 'M', '5512345678');


                                                                  -- ========================
                                                                  --  |  INSUMOS DE PRUEBA  |
                                                                  -- ========================


                                --  - 1.-  insumos con stock en la sucursal Centro, para probar Inventario y las alertas del Panel.

                                     --  2.- Las gasas quedan debajo del mínimo y el paracetamol caduca pronto (a propósito).

INSERT INTO insumos (nombre, unidad_medida, stock_minimo) VALUES ('Paracetamol 500 mg', 'Caja', 10);
INSERT INTO insumos (nombre, unidad_medida, stock_minimo) VALUES ('Gasas estériles', 'Paquete', 20);
INSERT INTO insumos (nombre, unidad_medida, stock_minimo) VALUES ('Jeringas 5 ml', 'Pieza', 50);
INSERT INTO insumos (nombre, unidad_medida, stock_minimo) VALUES ('Alcohol 70%', 'Litro', 5);

INSERT INTO lotes_insumo (insumo_id, sucursal_id, lote, cantidad, fecha_caducidad) SELECT id, 1, 'PAR-01', 30, CURRENT_DATE + 20 FROM insumos WHERE nombre = 'Paracetamol 500 mg';
INSERT INTO lotes_insumo (insumo_id, sucursal_id, lote, cantidad, fecha_caducidad) SELECT id, 1, 'GAS-01', 12, CURRENT_DATE + 400 FROM insumos WHERE nombre = 'Gasas estériles';
INSERT INTO lotes_insumo (insumo_id, sucursal_id, lote, cantidad, fecha_caducidad) SELECT id, 1, 'JER-01', 200, CURRENT_DATE + 700 FROM insumos WHERE nombre = 'Jeringas 5 ml';
INSERT INTO lotes_insumo (insumo_id, sucursal_id, lote, cantidad, fecha_caducidad) SELECT id, 1, 'ALC-01', 8, CURRENT_DATE + 365 FROM insumos WHERE nombre = 'Alcohol 70%';
