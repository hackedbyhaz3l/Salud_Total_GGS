                                                              -- ================================
                                                              --  |  SALUD TOTAL — SCHEMA.SQL  |
                                                              -- ================================


                            --  Base de datos del Sistema de Clínicas (PostgreSQL 16): tablas, reglas, seguridad y datos iniciales.

                        --  Uso: Docker la ejecuta sola la PRIMERA vez (para repetirla: docker compose down -v y docker compose up -d).




                                                                     -- ===================
                                                                     --  |  EXTENSIONES  |
                                                                     -- ===================


                                                            --  1.- cifrado y hash de datos sensibles

CREATE EXTENSION IF NOT EXISTS "pgcrypto";
                                                            --  2.- identificadores únicos (opcional)

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";



                                                           -- ======================================
                                                           --  |  MÓDULO 1 — SEGURIDAD Y ACCESOS  |
                                                           -- ======================================



                                                                    --  1.- Roles del sistema
                                          --   2.-Valores esperados: director, administrador, medico, recepcion, cajero

CREATE TABLE roles (id SERIAL PRIMARY KEY, nombre VARCHAR(40) NOT NULL UNIQUE, descripcion TEXT);

                                                                 --  3.- Sucursales de la clínica

CREATE TABLE sucursales (id SERIAL PRIMARY KEY, nombre VARCHAR(80) NOT NULL, direccion VARCHAR(200), telefono VARCHAR(20), activa BOOLEAN NOT NULL DEFAULT TRUE);

                                                        --  4.- Usuarios que inician sesión en el sistema

                                                  --  5.- password_hash → generado con bcrypt, nunca texto plano

CREATE TABLE usuarios (id SERIAL PRIMARY KEY, nombre VARCHAR(120) NOT NULL, email VARCHAR(150) NOT NULL UNIQUE, password_hash VARCHAR(255) NOT NULL, rol_id INTEGER NOT NULL REFERENCES roles(id), sucursal_id INTEGER REFERENCES sucursales(id), activo BOOLEAN NOT NULL DEFAULT TRUE, ultimo_acceso TIMESTAMPTZ, creado_en TIMESTAMPTZ NOT NULL DEFAULT now());

CREATE INDEX idx_usuarios_rol ON usuarios(rol_id);

                                               --  6.- Bitácora de auditoría (quién hizo qué, cuándo y desde dónde)

                                                          --  7.- accion → INSERT, UPDATE, DELETE, LOGIN

CREATE TABLE bitacora_auditoria (id BIGSERIAL PRIMARY KEY, usuario_id INTEGER REFERENCES usuarios(id), accion VARCHAR(50) NOT NULL, tabla_afectada VARCHAR(60), registro_id VARCHAR(60), detalle JSONB, ip_origen VARCHAR(45), fecha TIMESTAMPTZ NOT NULL DEFAULT now());

CREATE INDEX idx_bitacora_fecha ON bitacora_auditoria(fecha);



                                                             -- ===================================
                                                             --  |  MÓDULO 2 — MÉDICOS Y AGENDA  |
                                                             -- ===================================



                                                 --  1.- Médicos (ligados opcionalmente a un usuario del sistema)

CREATE TABLE medicos (id SERIAL PRIMARY KEY, usuario_id INTEGER UNIQUE REFERENCES usuarios(id), nombre_completo VARCHAR(150) NOT NULL, cedula_profesional VARCHAR(30) NOT NULL, especialidad VARCHAR(80), comision_pct NUMERIC(5,2) NOT NULL DEFAULT 70.00 CHECK (comision_pct BETWEEN 0 AND 100), activo BOOLEAN NOT NULL DEFAULT TRUE);

                                                       --  2.- Horario semanal de cada médico por sucursal

                                                                  --  3.- dia_semana → 1 = lunes

CREATE TABLE horarios_medico (id SERIAL PRIMARY KEY, medico_id INTEGER NOT NULL REFERENCES medicos(id) ON DELETE CASCADE, sucursal_id INTEGER NOT NULL REFERENCES sucursales(id), dia_semana SMALLINT NOT NULL CHECK (dia_semana BETWEEN 1 AND 7), hora_inicio TIME NOT NULL, hora_fin TIME NOT NULL, CHECK (hora_fin > hora_inicio));

CREATE INDEX idx_horario_medico ON horarios_medico(medico_id, dia_semana);

                                               --  1.- Bloqueos de agenda (vacaciones, juntas, cierres de sucursal)

CREATE TABLE bloqueos_horario (id SERIAL PRIMARY KEY, medico_id INTEGER REFERENCES medicos(id), sucursal_id INTEGER REFERENCES sucursales(id), fecha_inicio TIMESTAMPTZ NOT NULL, fecha_fin TIMESTAMPTZ NOT NULL, motivo VARCHAR(200), creado_por INTEGER REFERENCES usuarios(id), CHECK (fecha_fin > fecha_inicio));



                                                                -- ============================
                                                                --  |  MÓDULO 3 — PACIENTES  |
                                                                -- ============================



                                                                        --  1.- Pacientes

CREATE TABLE pacientes (id SERIAL PRIMARY KEY, nombre_completo VARCHAR(150) NOT NULL, fecha_nacimiento DATE, sexo CHAR(1) CHECK (sexo IN ('M', 'F', 'O')), telefono VARCHAR(20), email VARCHAR(150), direccion VARCHAR(200), creado_en TIMESTAMPTZ NOT NULL DEFAULT now());

                                            -- 2.-Índice de búsqueda por nombre (acepta búsquedas parciales en español)

CREATE INDEX idx_pacientes_nombre ON pacientes USING gin (to_tsvector('spanish', nombre_completo));

                                                       --  3.- Datos fiscales del paciente (para facturar)

CREATE TABLE datos_fiscales_paciente (id SERIAL PRIMARY KEY, paciente_id INTEGER NOT NULL REFERENCES pacientes(id) ON DELETE CASCADE, rfc VARCHAR(13) NOT NULL, razon_social VARCHAR(150), uso_cfdi VARCHAR(10), email_factura VARCHAR(150));



                                                                  -- ========================
                                                                  --  |  MÓDULO 4 — CITAS  |
                                                                  -- ========================



CREATE TYPE estado_cita AS ENUM ('agendada', 'confirmada', 'cancelada', 'atendida', 'no_asistio');

                                                                          --  1.- Citas

CREATE TABLE citas (id SERIAL PRIMARY KEY, paciente_id INTEGER NOT NULL REFERENCES pacientes(id), medico_id INTEGER NOT NULL REFERENCES medicos(id), sucursal_id INTEGER NOT NULL REFERENCES sucursales(id), fecha DATE NOT NULL, hora_inicio TIME NOT NULL, hora_fin TIME NOT NULL, estado estado_cita NOT NULL DEFAULT 'agendada', creado_por INTEGER REFERENCES usuarios(id), creado_en TIMESTAMPTZ NOT NULL DEFAULT now(), CHECK (hora_fin > hora_inicio));

                                            -- Evita citas encimadas: no permite dos citas activas del mismo médico y en el mismo día y a la misma hora de inicio.
                                                        
CREATE UNIQUE INDEX uq_cita_medico_horario ON citas (medico_id, fecha, hora_inicio) WHERE estado IN ('agendada', 'confirmada');



                                                            -- =====================================
                                                            --  |  MÓDULO 5 — EXPEDIENTE CLÍNICO  |
                                                            -- =====================================



                                                                    --  1.- Consultas médicas

CREATE TABLE consultas (id SERIAL PRIMARY KEY, cita_id INTEGER REFERENCES citas(id), paciente_id INTEGER NOT NULL REFERENCES pacientes(id), medico_id INTEGER NOT NULL REFERENCES medicos(id), sucursal_id INTEGER NOT NULL REFERENCES sucursales(id), fecha TIMESTAMPTZ NOT NULL DEFAULT now(), motivo TEXT, peso_kg NUMERIC(5,2), presion_arterial VARCHAR(10), talla_cm NUMERIC(5,2), diagnostico TEXT, tratamiento TEXT, notas TEXT);

CREATE INDEX idx_consultas_paciente ON consultas(paciente_id);

                                                             --  2.- Estudios adjuntos a una consulta

                                                     --  3.- tipo → laboratorio, radiografia, ultrasonido...

CREATE TABLE estudios_adjuntos (id SERIAL PRIMARY KEY, consulta_id INTEGER NOT NULL REFERENCES consultas(id) ON DELETE CASCADE, tipo VARCHAR(50), archivo_url VARCHAR(300) NOT NULL, fecha_subida TIMESTAMPTZ NOT NULL DEFAULT now());

                                                                         --  4.- Recetas

CREATE TABLE recetas (id SERIAL PRIMARY KEY, consulta_id INTEGER NOT NULL REFERENCES consultas(id), contenido TEXT NOT NULL, pdf_url VARCHAR(300), fecha_emision TIMESTAMPTZ NOT NULL DEFAULT now());



                                                         -- ===========================================
                                                         --  |  MÓDULO 6 — SERVICIOS, COBROS Y CAJA  |
                                                         -- ===========================================



                                                                  --  1.- Catálogo de servicios

                                                              --  2.- tipo → consulta, procedimiento

CREATE TABLE servicios (id SERIAL PRIMARY KEY, nombre VARCHAR(120) NOT NULL, tipo VARCHAR(50), precio_base NUMERIC(10,2) NOT NULL CHECK (precio_base >= 0));

                                                       --  3.- Cargos (servicios aplicados en una consulta)

CREATE TABLE cargos_consulta (id SERIAL PRIMARY KEY, consulta_id INTEGER NOT NULL REFERENCES consultas(id), servicio_id INTEGER NOT NULL REFERENCES servicios(id), cantidad INTEGER NOT NULL DEFAULT 1 CHECK (cantidad > 0), precio_unitario NUMERIC(10,2) NOT NULL, subtotal NUMERIC(10,2) GENERATED ALWAYS AS (cantidad * precio_unitario) STORED);

CREATE TYPE forma_pago AS ENUM ('efectivo', 'tarjeta_credito', 'tarjeta_debito', 'transferencia');

                                                                          --  4.- Cobros

CREATE TABLE cobros (id SERIAL PRIMARY KEY, consulta_id INTEGER REFERENCES consultas(id), paciente_id INTEGER NOT NULL REFERENCES pacientes(id), sucursal_id INTEGER NOT NULL REFERENCES sucursales(id), cajero_id INTEGER NOT NULL REFERENCES usuarios(id), total NUMERIC(10,2) NOT NULL CHECK (total >= 0), fecha TIMESTAMPTZ NOT NULL DEFAULT now());

                                                 --  5.- Pagos (un cobro puede pagarse con varias formas de pago)

CREATE TABLE pagos (id SERIAL PRIMARY KEY, cobro_id INTEGER NOT NULL REFERENCES cobros(id) ON DELETE CASCADE, forma_pago forma_pago NOT NULL, monto NUMERIC(10,2) NOT NULL CHECK (monto > 0));

                                                                      --  6.- Cortes de caja

CREATE TABLE cortes_caja (id SERIAL PRIMARY KEY, sucursal_id INTEGER NOT NULL REFERENCES sucursales(id), cajero_id INTEGER NOT NULL REFERENCES usuarios(id), fecha DATE NOT NULL DEFAULT CURRENT_DATE, turno VARCHAR(20), monto_sistema NUMERIC(10,2) NOT NULL, monto_fisico NUMERIC(10,2) NOT NULL, diferencia NUMERIC(10,2) GENERATED ALWAYS AS (monto_fisico - monto_sistema) STORED);

                                                                  --  7.- Comisiones de médicos

                                                                    --  8.- periodo → formato

CREATE TABLE comisiones_medicos (id SERIAL PRIMARY KEY, medico_id INTEGER NOT NULL REFERENCES medicos(id), consulta_id INTEGER NOT NULL REFERENCES consultas(id), monto NUMERIC(10,2) NOT NULL, porcentaje NUMERIC(5,2) NOT NULL, periodo VARCHAR(7) NOT NULL, pagada BOOLEAN NOT NULL DEFAULT FALSE);

                                                                     --  - Facturas (CFDI)

CREATE TABLE facturas (id SERIAL PRIMARY KEY, cobro_id INTEGER NOT NULL UNIQUE REFERENCES cobros(id), paciente_id INTEGER NOT NULL REFERENCES pacientes(id), folio_fiscal VARCHAR(60), rfc VARCHAR(13) NOT NULL, uso_cfdi VARCHAR(10), total NUMERIC(10,2) NOT NULL, fecha_emision TIMESTAMPTZ NOT NULL DEFAULT now(), pdf_url VARCHAR(300), xml_url VARCHAR(300));



                                                                -- =============================
                                                                --  |  MÓDULO 7 — INVENTARIO  |
                                                                -- =============================



                                                                   --  1.- Catálogo de insumos

                                                             --  2.- unidad_medida → pieza, caja, ml

CREATE TABLE insumos (id SERIAL PRIMARY KEY, nombre VARCHAR(120) NOT NULL, unidad_medida VARCHAR(20), stock_minimo INTEGER NOT NULL DEFAULT 0);

                                                       --  3.- Lotes de insumo por sucursal (con caducidad)

CREATE TABLE lotes_insumo (id SERIAL PRIMARY KEY, insumo_id INTEGER NOT NULL REFERENCES insumos(id), sucursal_id INTEGER NOT NULL REFERENCES sucursales(id), lote VARCHAR(50), cantidad INTEGER NOT NULL CHECK (cantidad >= 0), fecha_caducidad DATE);

CREATE INDEX idx_lote_caducidad ON lotes_insumo(fecha_caducidad);

CREATE TYPE tipo_movimiento AS ENUM ('entrada', 'salida', 'traspaso');

                                                --  - Movimientos de inventario (entradas, salidas y traspasos)

CREATE TABLE movimientos_inventario (id SERIAL PRIMARY KEY, insumo_id INTEGER NOT NULL REFERENCES insumos(id), sucursal_origen_id INTEGER REFERENCES sucursales(id), sucursal_destino_id INTEGER REFERENCES sucursales(id), tipo tipo_movimiento NOT NULL, cantidad INTEGER NOT NULL CHECK (cantidad > 0), usuario_id INTEGER NOT NULL REFERENCES usuarios(id), fecha TIMESTAMPTZ NOT NULL DEFAULT now());



                                                           -- ======================================
                                                           --  |  SEGURIDAD — ROW LEVEL SECURITY  |
                                                           -- ======================================



                                                        -- 1.- Activar RLS en la tabla de consultas clínicas
ALTER TABLE consultas ENABLE ROW LEVEL SECURITY;

                    --2.-  Un médico solo ve y registra sus propias consultas y administrador y director ven todo y 'app.medico_id' y 'app.rol' los define el backend en cada transacción (ver backend/src/db/rls.js). NULLIF evita error cuando no hay médico.
                                                        
                                        
                                            
CREATE POLICY medico_solo_sus_consultas ON consultas USING (medico_id = NULLIF(current_setting('app.medico_id', true), '')::INTEGER OR current_setting('app.rol', true) IN ('administrador', 'director')) WITH CHECK (medico_id = NULLIF(current_setting('app.medico_id', true), '')::INTEGER);



                                                -- ============================================================
                                                --  |  SEGURIDAD — USUARIO DE BASE DE DATOS PARA EL BACKEND  |
                                                -- ============================================================



                                 -- 1.- El backend NO se conecta como `postgres`, sino con un usuario propio de mínimo privilegio: `salud_total_api` (DB_USER en backend/.env).
                                             
                                                                        
                    -- 2.- No se crea aquí para no dejar contraseñas escritas en el esquema:  • Local: lo crea db/dev/03_dev_seed.sql • Producción:  paso "Crear el usuario de la API" del README.md.
                                                    
                                                                               --
                                                                    -- Permisos que recibe:

                                                    --   1.- SELECT, INSERT, UPDATE, DELETE en todas las tablas

                                                --   2.- USAGE, SELECT en las secuencias (necesario para los SERIAL)

                                             --   3.- Sin UPDATE ni DELETE en bitacora_auditoria (solo insertar y leer)



                                                                    -- =====================
                                                                    --  |  DATOS SEMILLA  |
                                                                    -- =====================



INSERT INTO roles (nombre, descripcion) VALUES ('director', 'Acceso total, incluidas finanzas');
INSERT INTO roles (nombre, descripcion) VALUES ('administrador', 'Gestión operativa de una o varias sucursales');
INSERT INTO roles (nombre, descripcion) VALUES ('medico', 'Acceso a sus pacientes y expedientes');
INSERT INTO roles (nombre, descripcion) VALUES ('recepcion', 'Agenda y cobro, sin ver diagnósticos');
INSERT INTO roles (nombre, descripcion) VALUES ('cajero', 'Cobros y corte de caja');

INSERT INTO sucursales (nombre) VALUES ('Centro');
INSERT INTO sucursales (nombre) VALUES ('Norte');
INSERT INTO sucursales (nombre) VALUES ('Poniente');

INSERT INTO servicios (nombre, tipo, precio_base) VALUES ('Consulta general', 'consulta', 600.00);
INSERT INTO servicios (nombre, tipo, precio_base) VALUES ('Retiro de puntos', 'procedimiento', 250.00);
INSERT INTO servicios (nombre, tipo, precio_base) VALUES ('Curación', 'procedimiento', 350.00);
INSERT INTO servicios (nombre, tipo, precio_base) VALUES ('Ecografía', 'procedimiento', 1200.00);
