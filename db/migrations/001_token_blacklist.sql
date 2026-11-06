                                                        -- ============================================
                                                        --  |  MIGRACIÓN 001: LISTA NEGRA DE TOKENS  |
                                                        -- ============================================


                        --  Permite que el logout sea real: guarda los tokens revocados para que ya no sirvan aunque no hayan expirado.
                                        --  Uso: Docker la ejecuta sola después de schema.sql (02_token_blacklist.sql).




                                                                -- =============================
                                                                --  |  TABLA TOKEN_BLACKLIST  |
                                                                -- =============================


                                                   --  - jti → ID único de cada token (viene dentro del JWT).

                                                              --  - usuario_id → dueño del token.

                                   --  - expira_en → cuándo vence el token; después de esa fecha ya no hace falta guardarlo.

                                                         --  - revocado_en → cuándo se cerró la sesión.

                                          --  - El índice por expira_en sirve para limpiar rápido los tokens vencidos.

CREATE TABLE token_blacklist (jti UUID PRIMARY KEY, usuario_id INTEGER NOT NULL REFERENCES usuarios(id), expira_en TIMESTAMPTZ NOT NULL, revocado_en TIMESTAMPTZ NOT NULL DEFAULT now());
CREATE INDEX idx_blacklist_expira ON token_blacklist(expira_en);


                                                                 -- ==========================
                                                                 --  |  ÍNDICE DE BITÁCORA  |
                                                                 -- ==========================


                                            --  - Hace más rápido buscar en la bitácora todo lo que hizo un usuario.

CREATE INDEX IF NOT EXISTS idx_bitacora_usuario ON bitacora_auditoria(usuario_id);
