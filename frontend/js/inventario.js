                                                                // ============================
                                                                // |  PANTALLA DE INVENTARIO  |
                                                                // ============================


                                    //  Existencias por sucursal, lotes, entradas, salidas, traspasos y catálogo de insumos.
                                           //  Uso: se carga en pages/inventario.html después de api.js y layout.js.


                                                                   // =======================
                                                                   // |  INICIO Y PERMISOS  |
                                                                   // =======================


                              //  1.- Administrador y Recepción registran movimientos; solo el Administrador crea o edita insumos.

                                                   //  2.- El Director solo consulta (igual que el backend).

if (iniciarLayout('inventario')) {
  const puedeMover = puede(['administrador', 'recepcion']);
  const esAdmin = puede(['administrador']);
  const $ = (id) => document.getElementById(id);
  let insumos = [];
  let editandoId = null;

  $('btnMovimiento').hidden = !puedeMover;
  $('btnInsumo').hidden = !esAdmin;


                                                                      // ================
                                                                      // |  UTILIDADES  |
                                                                      // ================


                                          //  1.- Sucursales: las 3 de schema.sql (todavía no hay ruta de sucursales).

                                     //  2.- fechaCorta('2026-10-25') → '25 oct 2026'.   ESTADOS → texto y clase del badge.

  const SUCURSALES = [{ id: 1, nombre: 'Centro' }, { id: 2, nombre: 'Norte' }, { id: 3, nombre: 'Poniente' }];
  const ESTADOS = { ok: 'OK', bajo: 'Bajo', agotado: 'Agotado' };
  const TIPOS = { entrada: 'Entrada', salida: 'Salida', traspaso: 'Traspaso' };

  const fechaCorta = (f) => (f ? new Date(`${f}T12:00:00`).toLocaleDateString('es-MX', { day: 'numeric', month: 'short', year: 'numeric' }) : '—');
  const fechaHora = (f) => new Date(f).toLocaleString('es-MX', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
  const vacio = (cols, texto) => `<tr><td colspan="${cols}" class="vacio">${texto}</td></tr>`;

  function enDias(f) {
    if (!f) return Infinity;
    const hoy = new Date(); hoy.setHours(12, 0, 0, 0);
    return Math.round((new Date(`${f}T12:00:00`) - hoy) / 86400000);
  }


                                                                      // =================
                                                                      // |  EXISTENCIAS  |
                                                                      // =================


                           //  1.- Pide /inventario/insumos con la sucursal elegida (o todas) y filtra por texto y "solo stock bajo".

                                                      //  2.- Caducidad en rojo si es en 30 días o menos.

                                   //  3.- Botón Lotes → abre una fila con cada lote (sucursal, lote, cantidad y caducidad).

  async function cargarInsumos() {
    const tb = $('tbInsumos');
    tb.innerHTML = vacio(6, 'Cargando...');
    try {
      const q = new URLSearchParams();
      if ($('filtroSucursal').value) q.set('sucursal_id', $('filtroSucursal').value);
      insumos = await api(`/inventario/insumos?${q}`);
      $('m_insumo').innerHTML = '<option value="">Elige un insumo</option>' +
        insumos.map((i) => `<option value="${i.id}">${esc(i.nombre)}${i.unidad_medida ? ' (' + esc(i.unidad_medida) + ')' : ''}</option>`).join('');
      pintarInsumos();
    } catch (err) {
      tb.innerHTML = vacio(6, 'No se pudo cargar el inventario');
      avisar(err.message, true);
    }
  }

  function pintarInsumos() {
    const texto = $('filtroTexto').value.trim().toLowerCase();
    const lista = insumos.filter((i) =>
      (!texto || i.nombre.toLowerCase().includes(texto)) &&
      (!$('filtroBajo').checked || i.estado !== 'ok'));

    if (!lista.length) {
      $('tbInsumos').innerHTML = vacio(6, insumos.length ? 'Ningún insumo coincide con el filtro' : 'No hay insumos. Crea el primero con "+ Insumo"');
      return;
    }
    $('tbInsumos').innerHTML = lista.map((i) => `
      <tr>
        <td><b>${esc(i.nombre)}</b>${i.unidad_medida ? ` <span class="muted">${esc(i.unidad_medida)}</span>` : ''}</td>
        <td><b>${esc(i.existencia)}</b></td>
        <td>${esc(i.stock_minimo)}</td>
        <td class="${enDias(i.proxima_caducidad) <= 30 ? 'err' : ''}">${esc(fechaCorta(i.proxima_caducidad))}</td>
        <td><span class="badge ${esc(i.estado)}">${ESTADOS[i.estado]}</span></td>
        <td class="nowrap">
          <button class="btn sec chico" data-lotes="${i.id}">Lotes</button>
          ${esAdmin ? `<button class="btn sec chico" data-editar="${i.id}">Editar</button>` : ''}
        </td>
      </tr>
      <tr class="detalle" id="lotes-${i.id}" hidden><td colspan="6"></td></tr>`).join('');
  }

  $('filtroSucursal').addEventListener('change', () => { cargarInsumos(); cargarMovimientos(); });
  $('filtroTexto').addEventListener('input', pintarInsumos);
  $('filtroBajo').addEventListener('change', pintarInsumos);


                                                                    // ====================
                                                                    // |  LOTES Y EDITAR  |
                                                                    // ====================


                            //  1.- Lotes: pide /inventario/insumos/:id/lotes y lo muestra debajo del insumo (otro clic lo cierra).

                                                  //  2.- Editar: abre el formulario de insumo con sus datos.

  $('tbInsumos').addEventListener('click', async (e) => {
    const idLotes = e.target.dataset.lotes;
    const idEditar = e.target.dataset.editar;

    if (idLotes) {
      const fila = $(`lotes-${idLotes}`);
      if (!fila.hidden) return (fila.hidden = true);
      fila.hidden = false;
      const celda = fila.firstElementChild;
      celda.textContent = 'Cargando...';
      try {
        const q = new URLSearchParams();
        if ($('filtroSucursal').value) q.set('sucursal_id', $('filtroSucursal').value);
        const lotes = await api(`/inventario/insumos/${Number(idLotes)}/lotes?${q}`);
        celda.innerHTML = lotes.length ? `<div class="lotes">${lotes.map((l) => `
          <div class="lote ${l.por_caducar ? 'alerta' : ''}">
            <span>${esc(l.sucursal)} · ${esc(l.lote || 'sin lote')}</span>
            <b>${esc(l.cantidad)}</b>
            <small>Caduca: ${esc(fechaCorta(l.fecha_caducidad))}</small>
          </div>`).join('')}</div>` : '<p class="vacio">Sin existencias</p>';
      } catch (err) {
        celda.textContent = 'No se pudieron cargar los lotes';
        avisar(err.message, true);
      }
    }

    if (idEditar) {
      const i = insumos.find((x) => x.id === Number(idEditar));
      if (i) abrirInsumo(i);
    }
  });


                                                                 // ==========================
                                                                 // |  FORMULARIO DE INSUMO  |
                                                                 // ==========================


                                       //  1.- Crear → POST /inventario/insumos.   Editar → PUT /inventario/insumos/:id.

                                           //  2.- El insumo nuevo empieza en 0: el stock se agrega con una Entrada.

  function abrirInsumo(i = null) {
    editandoId = i ? i.id : null;
    $('tituloInsumo').textContent = i ? `Editar · ${i.nombre}` : 'Nuevo insumo';
    $('i_nombre').value = i ? i.nombre : '';
    $('i_unidad').value = i ? i.unidad_medida || '' : '';
    $('i_minimo').value = i ? i.stock_minimo : 0;
    $('panelMov').classList.remove('abierto');
    $('panelInsumo').classList.add('abierto');
    $('i_nombre').focus();
  }

  $('btnInsumo').addEventListener('click', () => abrirInsumo());

  $('formInsumo').addEventListener('submit', async (e) => {
    e.preventDefault();
    const body = {
      nombre: $('i_nombre').value.trim(),
      stock_minimo: Number($('i_minimo').value),
    };
    if ($('i_unidad').value.trim()) body.unidad_medida = $('i_unidad').value.trim();
    if (body.nombre.length < 2) return avisar('El nombre necesita al menos 2 letras', true);
    if (!Number.isInteger(body.stock_minimo) || body.stock_minimo < 0) return avisar('El stock mínimo es un número entero de 0 en adelante', true);

    $('btnGuardarInsumo').disabled = true;
    try {
      await api(editandoId ? `/inventario/insumos/${editandoId}` : '/inventario/insumos', { method: editandoId ? 'PUT' : 'POST', body });
      avisar(editandoId ? 'Insumo actualizado' : 'Insumo creado');
      $('panelInsumo').classList.remove('abierto');
      cargarInsumos();
    } catch (err) {
      avisar(err.message, true);
    } finally {
      $('btnGuardarInsumo').disabled = false;
    }
  });


                                                               // ==============================
                                                               // |  FORMULARIO DE MOVIMIENTO  |
                                                               // ==============================


                   //  1.- Según el tipo se muestran los campos: entrada → Llega a + lote y caducidad; salida → Sale de; traspaso → los dos.

                                  //  2.- En salida y traspaso se descuenta primero lo que caduca antes (lo hace el backend).

                                   //  3.- Si no alcanza el stock, el backend responde 409 con cuánto hay y no se mueve nada.

  const AYUDA = {
    entrada: 'Suma al stock de la sucursal. Si el lote y la caducidad ya existen, se suma a ese mismo lote.',
    salida: 'Descuenta del stock. Sale primero lo que caduca antes.',
    traspaso: 'Pasa stock de una sucursal a otra con sus mismos lotes y caducidades.',
  };

  function ajustarCampos() {
    const tipo = $('m_tipo').value;
    $('campoOrigen').hidden = tipo === 'entrada';
    $('campoDestino').hidden = tipo === 'salida';
    $('campoLote').hidden = tipo !== 'entrada';
    $('campoCaducidad').hidden = tipo !== 'entrada';
    $('m_ayuda').textContent = AYUDA[tipo];
  }

  function abrirMovimiento() {
    $('formMov').reset();
    const miSucursal = usuario.sucursal_id || Number($('filtroSucursal').value) || 1;
    $('m_origen').value = miSucursal;
    $('m_destino').value = miSucursal;
    ajustarCampos();
    $('panelInsumo').classList.remove('abierto');
    $('panelMov').classList.add('abierto');
    $('m_insumo').focus();
  }

  $('btnMovimiento').addEventListener('click', abrirMovimiento);
  $('m_tipo').addEventListener('change', ajustarCampos);

  $('formMov').addEventListener('submit', async (e) => {
    e.preventDefault();
    const tipo = $('m_tipo').value;
    const body = { tipo, insumo_id: Number($('m_insumo').value), cantidad: Number($('m_cantidad').value) };
    if (tipo !== 'entrada') body.sucursal_origen_id = Number($('m_origen').value);
    if (tipo !== 'salida') body.sucursal_destino_id = Number($('m_destino').value);
    if (tipo === 'entrada') {
      if ($('m_lote').value.trim()) body.lote = $('m_lote').value.trim();
      if ($('m_caducidad').value) body.fecha_caducidad = $('m_caducidad').value;
    }

    if (!body.insumo_id) return avisar('Elige un insumo', true);
    if (!Number.isInteger(body.cantidad) || body.cantidad < 1) return avisar('La cantidad es un número entero mayor a 0', true);
    if (tipo === 'traspaso' && body.sucursal_origen_id === body.sucursal_destino_id) return avisar('El traspaso necesita sucursales distintas', true);

    $('btnGuardarMov').disabled = true;
    try {
      await api('/inventario/movimientos', { method: 'POST', body });
      avisar(`${TIPOS[tipo]} registrada`);
      $('panelMov').classList.remove('abierto');
      cargarInsumos();
      cargarMovimientos();
    } catch (err) {
      avisar(err.message, true);
    } finally {
      $('btnGuardarMov').disabled = false;
    }
  });

  document.querySelectorAll('[data-cerrar]').forEach((b) =>
    b.addEventListener('click', () => $(b.dataset.cerrar).classList.remove('abierto')));


                                                                       // ===============
                                                                       // |  HISTORIAL  |
                                                                       // ===============


                                                 //  - Últimos 50 movimientos de (o hacia) la sucursal elegida.

  async function cargarMovimientos() {
    const tb = $('tbMovs');
    try {
      const q = new URLSearchParams({ limite: 50 });
      if ($('filtroSucursal').value) q.set('sucursal_id', $('filtroSucursal').value);
      const movs = await api(`/inventario/movimientos?${q}`);
      tb.innerHTML = movs.length ? movs.map((m) => `
        <tr>
          <td>${esc(fechaHora(m.fecha))}</td>
          <td><span class="badge mov-${esc(m.tipo)}">${TIPOS[m.tipo]}</span></td>
          <td>${esc(m.insumo)}</td>
          <td><b>${m.tipo === 'salida' ? '−' : m.tipo === 'entrada' ? '+' : ''}${esc(m.cantidad)}</b> ${esc(m.unidad_medida || '')}</td>
          <td>${m.tipo === 'traspaso' ? `${esc(m.origen)} → ${esc(m.destino)}` : esc(m.origen || m.destino)}</td>
          <td>${esc(m.usuario)}</td>
        </tr>`).join('') : vacio(6, 'Todavía no hay movimientos');
    } catch (err) {
      tb.innerHTML = vacio(6, 'No se pudieron cargar los movimientos');
      avisar(err.message, true);
    }
  }


                                                                       // ==============
                                                                       // |  ARRANQUE  |
                                                                       // ==============


  const opciones = SUCURSALES.map((s) => `<option value="${s.id}">${s.nombre}</option>`).join('');
  $('filtroSucursal').innerHTML = '<option value="">Todas</option>' + opciones;
  $('m_origen').innerHTML = opciones;
  $('m_destino').innerHTML = opciones;

                         //  //  - Si llega desde Inicio con ?movimiento=1, abre el formulario de movimiento cuando cargan los insumos.

  cargarInsumos().then(() => {
    if (puedeMover && new URLSearchParams(location.search).has('movimiento')) abrirMovimiento();
  });
  cargarMovimientos();
}
