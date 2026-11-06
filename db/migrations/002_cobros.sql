                                                                -- =============================
                                                                --  |  MIGRACIÓN 002 — COBROS  |
                                                                -- =============================


                                --  1.- Prepara la base para el módulo de Cobros. Se puede correr varias veces sin romper nada.

                                       --  2.- En una base nueva corre sola (docker-compose la monta como 04_cobros.sql).

                                        --  3.- En una base que ya existe se corre a mano (ver README, sección Cobros).



                                                             -- ==================================
                                                             --  |  UNA CONSULTA, UN SOLO COBRO  |
                                                             -- ==================================


                               --  - Evita cobrar dos veces la misma consulta (aunque dos cajeros le den al mismo tiempo → 409).

CREATE UNIQUE INDEX IF NOT EXISTS uq_cobro_consulta ON cobros (consulta_id) WHERE consulta_id IS NOT NULL;



                                                                 -- ===========================
                                                                 --  |  CONSULTAS POR COBRAR  |
                                                                 -- ===========================


                               --  1.- El cajero NO puede leer la tabla consultas (RLS): ahí vienen diagnósticos y tratamientos.

                               --  2.- Esta función le da SOLO lo necesario para cobrar: id, fecha, paciente, médico y sucursal.

                           --  3.- SECURITY DEFINER → corre con permisos del dueño de las tablas, pero nunca regresa datos clínicos.

                                 --  4.- Solo regresa consultas que todavía no tienen cobro. Las fechas van en hora de México.

                     --  5.- Uso: SELECT * FROM consultas_por_cobrar('2026-10-15');  ·  consultas_por_cobrar(NULL, 7) → solo la consulta 7.

CREATE OR REPLACE FUNCTION consultas_por_cobrar(p_fecha DATE DEFAULT NULL, p_consulta INTEGER DEFAULT NULL) RETURNS TABLE (consulta_id INTEGER, fecha TIMESTAMPTZ, paciente_id INTEGER, paciente VARCHAR, medico VARCHAR, sucursal_id INTEGER, sucursal VARCHAR) LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public, pg_temp AS $$ SELECT c.id, c.fecha, c.paciente_id, p.nombre_completo, m.nombre_completo, c.sucursal_id, s.nombre FROM consultas c JOIN pacientes p ON p.id = c.paciente_id JOIN medicos m ON m.id = c.medico_id JOIN sucursales s ON s.id = c.sucursal_id WHERE (p_fecha IS NULL OR (c.fecha AT TIME ZONE 'America/Mexico_City')::date = p_fecha) AND (p_consulta IS NULL OR c.id = p_consulta) AND NOT EXISTS (SELECT 1 FROM cobros co WHERE co.consulta_id = c.id) ORDER BY c.fecha; $$;



                                                                -- =============================
                                                                --  |  PERMISOS DE LA FUNCIÓN  |
                                                                -- =============================


                                               --  1.- Nadie la puede usar por defecto (REVOKE ... FROM PUBLIC).

                                              --  2.- Solo el usuario del backend (salud_total_api), si ya existe.

REVOKE ALL ON FUNCTION consultas_por_cobrar(DATE, INTEGER) FROM PUBLIC;

DO $$ BEGIN IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'salud_total_api') THEN GRANT EXECUTE ON FUNCTION consultas_por_cobrar(DATE, INTEGER) TO salud_total_api; END IF; END $$;
