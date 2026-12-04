                                                           // ======================================
                                                           // |  LAYOUT DE LAS PANTALLAS INTERNAS  |
                                                           // ======================================


                         //  1.- Lo que comparten todas las pantallas después del login: protección, menú por rol, cerrar sesión y avisos.
                                            //  Uso: se carga después de api.js y antes del script de cada pantalla.



                                                                 // ==========================
                                                                 // |  USUARIO Y PROTECCIÓN  |
                                                                 // ==========================


                                                          //  1.- Lee el usuario guardado en el login.

                                           //  2.- Si no hay token, regresa al login: nadie entra sin iniciar sesión.

const usuario = JSON.parse(localStorage.getItem('usuario') || '{}');

if (!localStorage.getItem('token')) {
  location.href = '../index.html';
}


                                                                    // =====================
                                                                    // |  MÓDULOS Y ROLES  |
                                                                    // =====================


                              //  1.- Cada módulo dice qué roles lo pueden ver; el menú y el inicio solo muestran los permitidos.

                                                //  2.- listo: false → aparece en el inicio como "Próximamente".

                         //  3.- Los roles son los mismos que revisa el backend: aunque alguien escriba la URL, la API le responde 403.

const MODULOS = [
  { id: 'inicio',     nombre: 'Inicio',     url: 'dashboard.html',  listo: true,  roles: ['director', 'administrador', 'medico', 'recepcion', 'cajero'], desc: '' },
  { id: 'pacientes',  nombre: 'Pacientes',  url: 'pacientes.html',  listo: true,  roles: ['director', 'administrador', 'medico', 'recepcion'], desc: 'Registro, búsqueda y datos de pacientes.' },
  { id: 'citas',      nombre: 'Citas',      url: 'citas.html',      listo: true,  roles: ['director', 'administrador', 'recepcion'], desc: 'Agenda del día por médico y sucursal.' },
  { id: 'consultas',  nombre: 'Consultas',  url: 'consultas.html',  listo: true,  roles: ['medico'], desc: 'Tus citas, consultas, recetas y expedientes.' },
  { id: 'cobros',     nombre: 'Cobros',     url: 'cobros.html',     listo: true,  roles: ['cajero', 'recepcion', 'administrador', 'director'], desc: 'Cobros, formas de pago y corte de caja.' },
  { id: 'inventario', nombre: 'Inventario', url: 'inventario.html', listo: true,  roles: ['administrador', 'recepcion', 'director'], desc: 'Existencias y movimientos.' },
  { id: 'panel',      nombre: 'Panel',      url: 'panel.html',      listo: true,  roles: ['director', 'administrador'], desc: 'Indicadores del día y del mes.' },
  { id: 'bitacora',   nombre: 'Bitácora',   url: 'bitacora.html',   listo: true,  roles: ['director', 'administrador'], desc: 'Quién hizo qué, logins y logs del servidor.' },
];

function puede(roles) {
  return roles.includes(usuario.rol);
}


                                                                     // ===================
                                                                     // |  ESCAPAR TEXTO  |
                                                                     // ===================


                                             //  1.- Convierte < > & " ' en texto seguro antes de meterlo al HTML.

                      //  2.- Evita XSS: si alguien registra un paciente con <script> en el nombre, se muestra como texto y no se ejecuta.

function esc(texto) {
  return String(texto ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}


                                                                        // ============
                                                                        // |  AVISOS  |
                                                                        // ============


                               //  1.- avisar('Guardado') → aviso normal.   avisar('Algo falló', true) → aviso de error en rojo.

                                                            //  2.- Se oculta solo a los 3 segundos.

let temporizadorAviso;

function avisar(mensaje, esError = false) {
  const aviso = document.getElementById('aviso');
  if (!aviso) return;
  aviso.textContent = mensaje;
  aviso.className = 'aviso show' + (esError ? ' error' : '');
  clearTimeout(temporizadorAviso);
  temporizadorAviso = setTimeout(() => aviso.classList.remove('show'), 3000);
}



                                                                 // ===========================
                                                                 // |  BUSCADOR DE PACIENTES  |
                                                                 // ===========================


                    //  1.- buscadorPacientes(input, alElegir) → convierte un input en buscador con lista propia (se abre sola al escribir).

                        //  2.- Busca en /pacientes desde 2 letras, 250 ms después de dejar de escribir. Solo pinta la última búsqueda.

                                    //  3.- Teclado: ↓ ↑ para moverte, Enter para elegir, Esc para cerrar. También con clic.

                                 //  4.- Al elegir, el input queda como "Nombre (#ID)" y se llama alElegir(paciente, etiqueta).

function buscadorPacientes(input, alElegir) {
  input.removeAttribute('list');
  input.setAttribute('autocomplete', 'off');
  input.setAttribute('role', 'combobox');
  input.setAttribute('aria-expanded', 'false');
  input.parentElement.classList.add('con-sugerencias');

  const caja = document.createElement('div');
  caja.className = 'sugerencias';
  caja.setAttribute('role', 'listbox');
  caja.hidden = true;
  input.insertAdjacentElement('afterend', caja);

  let resultados = [];
  let activo = -1;
  let temporizador;
  let busqueda = 0;

  const cerrar = () => {
    caja.hidden = true;
    activo = -1;
    input.setAttribute('aria-expanded', 'false');
  };

  const mostrar = (html) => {
    caja.innerHTML = html;
    caja.hidden = false;
    input.setAttribute('aria-expanded', 'true');
  };

  function pintar() {
    if (!resultados.length) return mostrar('<div class="sug-vacio">Sin resultados</div>');
    mostrar(resultados.map((p, i) => `
      <div class="sug ${i === activo ? 'activa' : ''}" role="option" aria-selected="${i === activo}" data-i="${i}">
        <b>${esc(p.nombre_completo)}</b>
        <span>#${esc(p.id)}${p.telefono ? ' · ' + esc(p.telefono) : ''}</span>
      </div>`).join(''));
  }

  function elegir(i) {
    const p = resultados[i];
    if (!p) return;
    const etiqueta = `${p.nombre_completo} (#${p.id})`;
    input.value = etiqueta;
    cerrar();
    alElegir(p, etiqueta);
  }

  input.addEventListener('input', () => {
    const texto = input.value.trim();
    clearTimeout(temporizador);
    if (texto.length < 2 || /\(#\d+\)$/.test(texto)) return cerrar();
    mostrar('<div class="sug-vacio">Buscando...</div>');
    temporizador = setTimeout(async () => {
      const esta = ++busqueda;
      try {
        const data = await api(`/pacientes?${new URLSearchParams({ buscar: texto, limite: 8 })}`);
        if (esta !== busqueda) return;
        resultados = data.pacientes;
        activo = resultados.length ? 0 : -1;
        pintar();
      } catch (err) {
        cerrar();
        avisar(err.message, true);
      }
    }, 250);
  });

  input.addEventListener('keydown', (e) => {
    if (caja.hidden || !resultados.length) return;
    if (e.key === 'ArrowDown') { e.preventDefault(); activo = (activo + 1) % resultados.length; pintar(); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); activo = (activo - 1 + resultados.length) % resultados.length; pintar(); }
    else if (e.key === 'Enter' && activo >= 0) { e.preventDefault(); elegir(activo); }
    else if (e.key === 'Escape') cerrar();
  });

  caja.addEventListener('mousedown', (e) => {
    const opcion = e.target.closest('[data-i]');
    if (!opcion) return;
    e.preventDefault();
    elegir(Number(opcion.dataset.i));
  });

  input.addEventListener('blur', () => setTimeout(cerrar, 120));
}


                                                                    // ====================
                                                                    // |  INICIAR LAYOUT  |
                                                                    // ====================


                                        //  1.- Revisa que el rol pueda ver esta pantalla; si no, lo regresa al inicio.

                                        //  2.- Dibuja el menú (solo módulos listos y permitidos) con el actual marcado.

                                                    //  3.- Activa el botón Salir y la renovación del token.

function iniciarLayout(moduloActual) {
  const modulo = MODULOS.find((m) => m.id === moduloActual);
  if (modulo && !puede(modulo.roles)) {
    location.href = 'dashboard.html';
    return false;
  }

  const enlaces = MODULOS
    .filter((m) => m.listo && puede(m.roles))
    .map((m) => `<a href="${m.url}" class="${m.id === moduloActual ? 'activo' : ''}">${m.nombre}</a>`)
    .join('');

  document.getElementById('nav').innerHTML = `
    <span class="logo-text">Salud Total</span>
    <div class="nav-links">${enlaces}</div>
    <div class="nav-user">
      <span>${esc(usuario.nombre)} · <span class="rol">${esc(usuario.rol)}</span></span>
      <button id="logout">Salir</button>
    </div>`;

  document.getElementById('logout').addEventListener('click', async () => {
    try {
      await api('/auth/logout', { method: 'POST' });
    } catch {

      // Este aunque falle se cierra en local.

    }
    localStorage.clear();
    location.href = '../index.html';
  });

  iniciarRefresh();
  return true;
}
