                                                                 // ==========================
                                                                 // |  PANTALLA DE BITÁCORA  |
                                                                 // ==========================


                                 //  Auditoría (quién hizo qué y cuándo) y logs del servidor (peticiones y errores de la API).
                             //  Uso: se carga en pages/bitacora.html después de api.js y layout.js. Solo Director y Administrador.


if (iniciarLayout('bitacora')) {
  const $ = (id) => document.getElementById(id);
  let pagina = 1;
  let usuarios = new Map();


                                                                      // ================
                                                                      // |  UTILIDADES  |
                                                                      // ================


                                              //  1.- fechaHora() → '4 dic 2026, 10:32:05'.   hora() → '10:32:05'.

                                               //  2.- ACCIONES → nombre bonito y clase del badge de cada acción.

  const fechaHora = (f) => new Date(f).toLocaleString('es-MX', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', second: '2-digit' });
  const hora = (f) => new Date(f).toLocaleTimeString('es-MX', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
  const vacio = (cols, t) => `<tr><td colspan="${cols}" class="vacio">${t}</td></tr>`;

  const ACCIONES = {
    LOGIN: ['Login', 'acc-login'],
    LOGIN_FALLIDO: ['Login fallido', 'acc-fallido'],
    LOGOUT: ['Logout', 'acc-logout'],
    INSERT: ['Crear', 'acc-crear'],
    UPDATE: ['Modificar', 'acc-modificar'],
    DELETE: ['Borrar', 'acc-borrar'],
  };

  function tarjeta(titulo, valor, detalle = '', alerta = false) {
    return `<div class="kpi ${alerta ? 'alerta' : ''}"><span>${esc(titulo)}</span><b>${esc(valor)}</b>${detalle ? `<small>${esc(detalle)}</small>` : ''}</div>`;
  }


                                                                       // ==============
                                                                       // |  PESTAÑAS  |
                                                                       // ==============


                                    //  - Auditoría y Servidor: se muestra una a la vez. La de Servidor se carga al abrirla.

  document.querySelectorAll('[data-pestana]').forEach((b) => b.addEventListener('click', () => {
    document.querySelectorAll('[data-pestana]').forEach((x) => x.classList.toggle('activa', x === b));
    $('vista-auditoria').hidden = b.dataset.pestana !== 'auditoria';
    $('vista-servidor').hidden = b.dataset.pestana !== 'servidor';
    if (b.dataset.pestana === 'servidor') cargarServidor();
  }));


                                                                       // ===============
                                                                       // |  AUDITORÍA  |
                                                                       // ===============


                                 //  1.- Resumen de hoy: movimientos, logins, logins fallidos (rojo si hay) y usuarios activos.

                                       //  2.- Movimientos con filtros de usuario, acción, módulo y fechas; de 50 en 50.

                             //  3.- En "Detalle" sale lo que se guardó del movimiento (por ejemplo el correo de un login fallido).

  async function cargarResumen() {
    try {
      const r = await api('/bitacora/resumen');
      $('kpisBitacora').innerHTML = [
        tarjeta('Movimientos hoy', r.movimientos),
        tarjeta('Logins hoy', r.logins),
        tarjeta('Logins fallidos hoy', r.fallidos, r.fallidos ? 'revisa si es fuerza bruta' : 'ninguno', r.fallidos > 0),
        tarjeta('Usuarios activos hoy', r.usuarios),
      ].join('');
    } catch (err) {
      avisar(err.message, true);
    }
  }

  async function cargarUsuarios() {
    try {
      const lista = await api('/bitacora/usuarios');
      usuarios = new Map(lista.map((u) => [u.id, u]));
      $('fUsuario').innerHTML = '<option value="">Todos</option>' +
        lista.map((u) => `<option value="${u.id}">${esc(u.nombre)} · ${esc(u.rol)}</option>`).join('');
    } catch (err) {
      avisar(err.message, true);
    }
  }

  function detalle(d) {
    if (!d) return '—';
    return Object.entries(d).map(([k, v]) => `<span class="muted">${esc(k)}:</span> ${esc(v)}`).join('<br>');
  }

  async function cargarAuditoria() {
    const tb = $('tbAuditoria');
    tb.innerHTML = vacio(7, 'Cargando...');
    const q = new URLSearchParams({ pagina, limite: 50 });
    const filtros = { usuario_id: 'fUsuario', accion: 'fAccion', tabla: 'fTabla', desde: 'fDesde', hasta: 'fHasta' };
    for (const [k, id] of Object.entries(filtros)) if ($(id).value) q.set(k, $(id).value);
    try {
      const d = await api(`/bitacora?${q}`);
      tb.innerHTML = d.movimientos.length ? d.movimientos.map((m) => {
        const [nombre, clase] = ACCIONES[m.accion] || [m.accion, ''];
        return `
          <tr>
            <td class="nowrap">${esc(fechaHora(m.fecha))}</td>
            <td>${m.usuario ? `<b>${esc(m.usuario)}</b><br><span class="muted">${esc(m.rol)}</span>` : '<span class="muted">Desconocido</span>'}</td>
            <td><span class="badge ${clase}">${esc(nombre)}</span></td>
            <td>${esc(m.tabla_afectada || '—')}</td>
            <td>${esc(m.registro_id ? '#' + m.registro_id : '—')}</td>
            <td class="nowrap">${esc(m.ip_origen || '—')}</td>
            <td>${detalle(m.detalle)}</td>
          </tr>`;
      }).join('') : vacio(7, 'No hay movimientos con esos filtros');

      const paginas = Math.max(1, Math.ceil(d.total / d.limite));
      $('paginacion').innerHTML = `
        <span>${d.total} movimientos · página ${d.pagina} de ${paginas}</span>
        <button class="btn sec chico" data-ir="-1" ${d.pagina <= 1 ? 'disabled' : ''}>Anterior</button>
        <button class="btn sec chico" data-ir="1" ${d.pagina >= paginas ? 'disabled' : ''}>Siguiente</button>`;
    } catch (err) {
      tb.innerHTML = vacio(7, 'No se pudo cargar la bitácora');
      avisar(err.message, true);
    }
  }

  $('paginacion').addEventListener('click', (e) => {
    if (!e.target.dataset.ir) return;
    pagina += Number(e.target.dataset.ir);
    cargarAuditoria();
  });

  ['fUsuario', 'fAccion', 'fTabla', 'fDesde', 'fHasta'].forEach((id) =>
    $(id).addEventListener('change', () => { pagina = 1; cargarAuditoria(); }));

  $('btnLimpiar').addEventListener('click', () => {
    ['fUsuario', 'fAccion', 'fTabla', 'fDesde', 'fHasta'].forEach((id) => { $(id).value = ''; });
    pagina = 1;
    cargarAuditoria();
  });


                                                                       // ==============
                                                                       // |  SERVIDOR  |
                                                                       // ==============


                             //  1.- Peticiones a la API (método, ruta, estado, tiempo) y errores, de lo más nuevo a lo más viejo.

                         //  2.- Estado en color: 2xx correcto, 4xx rechazado (permisos, datos mal, no existe), 5xx error del servidor.

                                   //  3.- El filtro "Mostrar" solo filtra lo que ya se cargó; "Actualizar" vuelve a pedirlo.

  let servidor = { peticiones: [], errores: [] };

  const claseEstado = (e) => (e >= 500 ? 'est-5xx' : e >= 400 ? 'est-4xx' : 'est-ok');
  const nombreUsuario = (id) => (id && usuarios.get(id) ? usuarios.get(id).nombre : id ? `#${id}` : '—');

  function pintarServidor() {
    const p = servidor.peticiones;
    const lentas = p.filter((x) => x.ms > 1000).length;
    const rechazadas = p.filter((x) => x.estado >= 400 && x.estado < 500).length;
    $('kpisServidor').innerHTML = [
      tarjeta('Peticiones', p.length, `últimas ${servidor.maximo || 300}`),
      tarjeta('Rechazadas (4xx)', rechazadas, 'permisos, datos o rutas', false),
      tarjeta('Errores', servidor.errores.length, servidor.errores.length ? 'revisa la tabla de errores' : 'ninguno', servidor.errores.length > 0),
      tarjeta('Promedio', `${p.length ? Math.round(p.reduce((t, x) => t + x.ms, 0) / p.length) : 0} ms`, `${lentas} lentas (> 1 s)`, lentas > 0),
    ].join('');

    $('tbErrores').innerHTML = servidor.errores.length ? servidor.errores.map((e) => `
      <tr>
        <td class="nowrap">${esc(hora(e.fecha))}</td>
        <td><b>${esc(e.metodo)}</b> ${esc(e.ruta)}</td>
        <td>${esc(e.mensaje)}</td>
        <td>${esc(e.codigo || '—')}</td>
        <td>${esc(nombreUsuario(e.usuario_id))}</td>
      </tr>`).join('') : vacio(5, 'Sin errores desde que arrancó la API');

    const f = $('fEstado').value;
    const lista = p.filter((x) => !f || (f === 'ok' && x.estado < 400) || (f === '4xx' && x.estado >= 400 && x.estado < 500) || (f === '5xx' && x.estado >= 500));
    $('tbPeticiones').innerHTML = lista.length ? lista.map((x) => `
      <tr>
        <td class="nowrap">${esc(hora(x.fecha))}</td>
        <td><b>${esc(x.metodo)}</b></td>
        <td>${esc(x.ruta)}</td>
        <td><span class="badge ${claseEstado(x.estado)}">${esc(x.estado)}</span></td>
        <td class="nowrap">${esc(x.ms)} ms</td>
        <td>${esc(nombreUsuario(x.usuario_id))}</td>
        <td class="nowrap">${esc(x.ip)}</td>
      </tr>`).join('') : vacio(7, 'No hay peticiones con ese filtro');
  }

  async function cargarServidor() {
    try {
      servidor = await api('/bitacora/servidor');
      pintarServidor();
    } catch (err) {
      avisar(err.message, true);
    }
  }

  $('fEstado').addEventListener('change', pintarServidor);
  $('btnActualizar').addEventListener('click', cargarServidor);


                                                                       // ==============
                                                                       // |  ARRANQUE  |
                                                                       // ==============


  cargarUsuarios().then(cargarAuditoria);
  cargarResumen();
}
