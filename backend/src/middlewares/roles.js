                                                                  // =========================
                                                                  // |  MIDDLEWARE DE ROLES  |
                                                                  // =========================


                                                     // 1.- Decide si el rol del usuario puede usar una ruta.
                                                      //  2.- Va DESPUÉS de autenticar (necesita req.usuario).

                                                                      //  1.- Uso en una ruta:

                                             // 2.- router.post('/', permitirRoles('recepcion', 'administrador'), ...)

                                                // 3.- Roles: director, administrador, medico, recepcion, cajero...


                                                                    // ====================
                                                                    // |  PERMITIR ROLES  |
                                                                    // ====================


                                                      //  1.- Si el rol no está en la lista → 403 (prohibido).

function permitirRoles(...rolesPermitidos) {
  return (req, res, next) => {
    if (!req.usuario || !rolesPermitidos.includes(req.usuario.rol)) {
      return res.status(403).json({ error: 'No tienes permiso para esta acción' });
    }
    next();
  };
}

module.exports = { permitirRoles };
