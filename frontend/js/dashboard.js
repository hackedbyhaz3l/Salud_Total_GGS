                                                                    // =====================
                                                                    // |  PANEL PRINCIPAL  |
                                                                    // =====================


                                      //  1.- Pantalla de inicio: saludo y una tarjeta por cada módulo que el rol puede usar.
                                            //  Uso: se carga en pages/dashboard.html después de api.js y layout.js.



                                                                     // ===================
                                                                     // |  MENÚ Y SALUDO  |
                                                                     // ===================


iniciarLayout('inicio');

document.getElementById('user').textContent = usuario.nombre || '';
document.getElementById('rol').textContent = usuario.rol || '';


                                                                  // =========================
                                                                  // |  TARJETAS DE MÓDULOS  |
                                                                  // =========================


                                                 //  1.- Solo los módulos que el rol puede usar (menos Inicio).

                                            //  2.- Los que aún no están listos salen apagados como "Próximamente".

document.getElementById('content').innerHTML = `<div class="cards">${
  MODULOS
    .filter((m) => m.id !== 'inicio' && puede(m.roles))
    .map((m) => m.listo
      ? `<a class="card-mod" href="${m.url}"><h3>${m.nombre}</h3><p>${m.desc}</p></a>`
      : `<div class="card-mod off"><h3>${m.nombre}</h3><p>Próximamente</p></div>`)
    .join('')
}</div>`;
