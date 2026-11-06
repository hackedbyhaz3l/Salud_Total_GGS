                                                                  // ========================
                                                                  // |  PANTALLA DE COBROS  |
                                                                  // ========================


                           //  Cobrar consultas y servicios con una o varias formas de pago, ver los cobros del día y cerrar la caja.
                                             //  Uso: se carga en pages/cobros.html después de api.js y layout.js.


                                                                   // =======================
                                                                   // |  INICIO Y PERMISOS  |
                                                                   // =======================


                       //  1.- Cajero, Recepción y Administrador cobran y hacen corte; el Director solo consulta (igual que el backend).

if (iniciarLayout('cobros')) {
  const puedeCobrar = puede(['cajero', 'recepcion', 'administrador']);
  const $ = (id) => document.getElementById(id);
  const panel = $('panelForm');
  const form = $('formCobro');
  const pacientesEncontrados = new Map();
  let pendientes = new Map();
  let servicios = [];
  let consultaActual = null;

  if (puedeCobrar) {
    $('btnSinConsulta').hidden = false;
    $('secPendientes').hidden = false;
    $('secCorte').hidden = false;
  }


                                                                      // ================
                                                                      // |  UTILIDADES  |
                                                                      // ================


                                                //  1.- hoy() → fecha local YYYY-MM-DD.   hora(fecha) → '14:35'.

                      //  2.- mxn(150) → '$150.00'.   centavos(1.1) → 110 (las cuentas se hacen en centavos para no fallar por decimales).

  const FORMAS = { efectivo: 'Efectivo', tarjeta_credito: 'Tarjeta crédito', tarjeta_debito: 'Tarjeta débito', transferencia: 'Transferencia' };

  function hoy() {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }

  const hora = (f) => new Date(f).toLocaleTimeString('es-MX', { hour: '2-digit', minute: '2-digit' });
  const mxn = (n) => Number(n || 0).toLocaleString('es-MX', { style: 'currency', currency: 'MXN' });
  const centavos = (n) => Math.round(Number(n || 0) * 100);


                                                                       // ===============
                                                                       // |  CATÁLOGOS  |
                                                                       // ===============


                                          //  1.- Sucursales: las 3 de schema.sql (todavía no hay ruta de sucursales).

                                        //  2.- La sucursal del usuario sale elegida por defecto (si no la trae, la 1).

                                                 //  3.- Servicios: vienen de /cobros/servicios con su precio.

  const SUCURSALES = [{ id: 1, nombre: 'Centro' }, { id: 2, nombre: 'Norte' }, { id: 3, nombre: 'Poniente' }];
  const miSucursal = usuario.sucursal_id || 1;

  async function cargarCatalogos() {
    const opciones = SUCURSALES.map((s) => `<option value="${s.id}">${s.nombre}</option>`).join('');
    $('filtroSucursal').innerHTML = '<option value="">Todas</option>' + opciones;
    $('f_sucursal').innerHTML = opciones;
    $('corteSucursal').innerHTML = opciones;
    $('corteSucursal').value = miSucursal;
    if (!puedeCobrar) return;
    try {
      servicios = await api('/cobros/servicios');
    } catch (err) {
      avisar(err.message, true);
    }
  }


                                                                      // ================
                                                                      // |  POR COBRAR  |
                                                                      // ================


                                            //  1.- Pide /cobros/pendientes: consultas del día que no tienen cobro.

                                   //  2.- El botón Cobrar abre el formulario con el paciente y la sucursal de esa consulta.

  async function cargarPendientes() {
    if (!puedeCobrar) return;
    const tb = $('tbPendientes');
    tb.innerHTML = '<tr><td colspan="5" class="vacio">Cargando...</td></tr>';
    try {
      const lista = await api(`/cobros/pendientes?${new URLSearchParams({ fecha: $('filtroFecha').value })}`);
      const suc = $('filtroSucursal').value;
      const filtrada = suc ? lista.filter((c) => String(c.sucursal_id) === suc) : lista;
      pendientes = new Map(filtrada.map((c) => [String(c.consulta_id), c]));

      if (!filtrada.length) {
        tb.innerHTML = '<tr><td colspan="5" class="vacio">No hay consultas pendientes de cobro</td></tr>';
        return;
      }
      tb.innerHTML = filtrada.map((c) => `
        <tr>
          <td><b>${esc(hora(c.fecha))}</b></td>
          <td>${esc(c.paciente)}</td>
          <td>${esc(c.medico)}</td>
          <td>${esc(c.sucursal)}</td>
          <td><button class="btn chico" data-cobrar="${Number(c.consulta_id)}">Cobrar</button></td>
        </tr>`).join('');
    } catch (err) {
      tb.innerHTML = '<tr><td colspan="5" class="vacio">No se pudieron cargar los pendientes</td></tr>';
      avisar(err.message, true);
    }
  }

  $('tbPendientes').addEventListener('click', (e) => {
    const c = pendientes.get(e.target.dataset.cobrar);
    if (c) abrirForm(c);
  });


                                                                    // ====================
                                                                    // |  COBROS DEL DÍA  |
                                                                    // ====================


                               //  1.- Pide /cobros con la fecha y sucursal elegidas; arriba muestra cuántos van y cuánto suman.

  async function cargarCobros() {
    const tb = $('tbCobros');
    tb.innerHTML = '<tr><td colspan="6" class="vacio">Cargando...</td></tr>';
    try {
      const q = new URLSearchParams({ fecha: $('filtroFecha').value });
      if ($('filtroSucursal').value) q.set('sucursal_id', $('filtroSucursal').value);
      const lista = await api(`/cobros?${q}`);
      const suma = lista.reduce((t, c) => t + centavos(c.total), 0);
      $('totalDia').textContent = `${lista.length} cobro(s) · ${mxn(suma / 100)}`;

      if (!lista.length) {
        tb.innerHTML = '<tr><td colspan="6" class="vacio">No hay cobros este día</td></tr>';
        return;
      }
      tb.innerHTML = lista.map((c) => `
        <tr>
          <td><b>${esc(hora(c.fecha))}</b></td>
          <td>${esc(c.paciente)}${c.consulta_id ? '' : ' <span class="badge">sin consulta</span>'}</td>
          <td>${esc(c.sucursal)}</td>
          <td>${c.pagos.map((p) => `${esc(FORMAS[p.forma_pago] || p.forma_pago)} ${esc(mxn(p.monto))}`).join('<br>')}</td>
          <td><b>${esc(mxn(c.total))}</b></td>
          <td>${esc(c.cajero)}</td>
        </tr>`).join('');
    } catch (err) {
      tb.innerHTML = '<tr><td colspan="6" class="vacio">No se pudieron cargar los cobros</td></tr>';
      avisar(err.message, true);
    }
  }


                                                                  // =========================
                                                                  // |  FORMULARIO — LÍNEAS  |
                                                                  // =========================


                                            //  1.- agregarServicio() → una línea con servicio, cantidad y subtotal.

                                  //  2.- agregarPago() → una línea con forma de pago y monto; propone lo que falta por pagar.

                                                               //  3.- El botón ✕ quita la línea.

  function agregarServicio(servicioId = '') {
    const fila = document.createElement('div');
    fila.className = 'linea';
    fila.innerHTML = `
      <select class="l-servicio" aria-label="Servicio"><option value="">Elige un servicio</option>${servicios.map((s) => `<option value="${s.id}">${esc(s.nombre)} · ${esc(mxn(s.precio_base))}</option>`).join('')}</select>
      <input class="l-cantidad" type="number" min="1" max="99" value="1" aria-label="Cantidad">
      <b class="l-subtotal">$0.00</b>
      <button type="button" class="btn peligro chico" data-quitar aria-label="Quitar">✕</button>`;
    fila.querySelector('.l-servicio').value = servicioId;
    $('f_servicios').appendChild(fila);
  }

  function agregarPago() {
    const { total, pagado } = recalcular();
    const fila = document.createElement('div');
    fila.className = 'linea';
    fila.innerHTML = `
      <select class="p-forma" aria-label="Forma de pago">${Object.entries(FORMAS).map(([k, v]) => `<option value="${k}">${v}</option>`).join('')}</select>
      <input class="p-monto" type="number" step="0.01" min="0" aria-label="Monto">
      <span></span>
      <button type="button" class="btn peligro chico" data-quitar aria-label="Quitar">✕</button>`;
    const falta = total - pagado;
    fila.querySelector('.p-monto').value = falta > 0 ? (falta / 100).toFixed(2) : '';
    fila.querySelector('.p-monto').dataset.auto = '1';
    $('f_pagos').appendChild(fila);
  }


                                                                 // ==========================
                                                                 // |  FORMULARIO — CUENTAS  |
                                                                 // ==========================


                                      //  1.- Calcula subtotales, total, lo que falta por pagar y el cambio (en centavos).

                                  //  2.- Si solo hay una forma de pago y no la has editado, su monto se ajusta solo al total.

                          //  3.- El precio aquí es solo para mostrar: el total real lo calcula el backend con los precios de la base.

  function recalcular() {
    let total = 0;
    for (const f of $('f_servicios').children) {
      const s = servicios.find((x) => x.id === Number(f.querySelector('.l-servicio').value));
      const cantidad = Math.max(0, Math.floor(Number(f.querySelector('.l-cantidad').value) || 0));
      const subtotal = s ? centavos(s.precio_base) * cantidad : 0;
      f.querySelector('.l-subtotal').textContent = mxn(subtotal / 100);
      total += subtotal;
    }

    const filasPago = [...$('f_pagos').children];
    if (filasPago.length === 1 && filasPago[0].querySelector('.p-monto').dataset.auto === '1') {
      filasPago[0].querySelector('.p-monto').value = total ? (total / 100).toFixed(2) : '';
    }

    let pagado = 0;
    let efectivo = 0;
    for (const f of filasPago) {
      const monto = centavos(f.querySelector('.p-monto').value);
      pagado += monto;
      if (f.querySelector('.p-forma').value === 'efectivo') efectivo += monto;
    }

    const falta = total - pagado;
    $('f_total').textContent = mxn(total / 100);
    $('f_restante').textContent = falta < 0 ? `Sobran ${mxn(-falta / 100)}` : mxn(falta / 100);
    $('f_restante').classList.toggle('err', falta !== 0);

    const recibido = centavos($('f_recibido').value);
    $('f_cambio').textContent = recibido ? (recibido >= efectivo ? mxn((recibido - efectivo) / 100) : 'Falta efectivo') : '—';
    return { total, pagado };
  }

  panel.addEventListener('input', (e) => {
    if (e.target.classList.contains('p-monto')) e.target.dataset.auto = '0';
    recalcular();
  });

  panel.addEventListener('click', (e) => {
    if (!e.target.hasAttribute('data-quitar')) return;
    e.target.closest('.linea').remove();
    recalcular();
  });

  $('btnAddServicio').addEventListener('click', () => { agregarServicio(); recalcular(); });
  $('btnAddPago').addEventListener('click', () => { agregarPago(); recalcular(); });


                                                                   // ======================
                                                                   // |  ABRIR FORMULARIO  |
                                                                   // ======================


                              //  1.- Con consulta: paciente y sucursal fijos, y ya trae "Consulta general" como primer servicio.

                                          //  2.- Sin consulta: escoges el paciente de las sugerencias y la sucursal.

  function abrirForm(consulta = null) {
    consultaActual = consulta;
    form.reset();
    $('f_servicios').innerHTML = '';
    $('f_pagos').innerHTML = '';

    $('tituloForm').textContent = consulta ? `Cobro · consulta #${consulta.consulta_id} · ${consulta.medico}` : 'Cobro sin consulta';
    $('f_paciente').value = consulta ? `${consulta.paciente} (#${consulta.paciente_id})` : '';
    $('f_paciente').readOnly = Boolean(consulta);
    $('f_sucursal').value = consulta ? consulta.sucursal_id : miSucursal;
    $('f_sucursal').disabled = Boolean(consulta);

    const general = servicios.find((s) => s.tipo === 'consulta');
    agregarServicio(consulta && general ? general.id : '');
    agregarPago();
    recalcular();

    panel.classList.add('abierto');
    panel.scrollIntoView({ behavior: 'smooth', block: 'start' });
    if (!consulta) $('f_paciente').focus();
  }

  $('btnSinConsulta').addEventListener('click', () => abrirForm());
  $('btnCancelar').addEventListener('click', () => panel.classList.remove('abierto'));


                                                                    // =====================
                                                                    // |  BUSCAR PACIENTE  |
                                                                    // =====================


                             //  1.- Igual que en Citas: busca en /pacientes mientras escribes; cada sugerencia termina con (#ID).

  buscadorPacientes($('f_paciente'), (p, etiqueta) => pacientesEncontrados.set(etiqueta, p.id));


                                                                        // ============
                                                                        // |  COBRAR  |
                                                                        // ============


                                  //  1.- Revisa servicios, montos y que los pagos cuadren con el total antes de mandar nada.

                                        //  2.- Manda POST /cobros con los servicios (sin precios) y las formas de pago.

                                       //  3.- Si sale bien: cierra el formulario y refresca pendientes, cobros y corte.

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const lineas = [...$('f_servicios').children].map((f) => ({
      servicio_id: Number(f.querySelector('.l-servicio').value),
      cantidad: Math.floor(Number(f.querySelector('.l-cantidad').value)),
    }));
    const pagos = [...$('f_pagos').children].map((f) => ({
      forma_pago: f.querySelector('.p-forma').value,
      monto: centavos(f.querySelector('.p-monto').value) / 100,
    }));

    if (!lineas.length || lineas.some((l) => !l.servicio_id || !(l.cantidad >= 1 && l.cantidad <= 99))) return avisar('Elige cada servicio y su cantidad (1 a 99)', true);
    if (!pagos.length || pagos.some((p) => !(p.monto > 0))) return avisar('Cada forma de pago necesita un monto mayor a 0', true);
    const { total, pagado } = recalcular();
    if (total !== pagado) return avisar('Los pagos no cuadran con el total', true);

    const body = { servicios: lineas, pagos };
    if (consultaActual) {
      body.consulta_id = consultaActual.consulta_id;
    } else {
      body.paciente_id = pacientesEncontrados.get($('f_paciente').value.trim());
      body.sucursal_id = Number($('f_sucursal').value);
      if (!body.paciente_id) return avisar('Elige un paciente de la lista de sugerencias', true);
    }

    $('btnCobrar').disabled = true;
    try {
      await api('/cobros', { method: 'POST', body });
      avisar(`Cobro registrado · ${mxn(total / 100)}`);
      panel.classList.remove('abierto');
      refrescar();
    } catch (err) {
      avisar(err.message, true);
    } finally {
      $('btnCobrar').disabled = false;
    }
  });


                                                                     // ===================
                                                                     // |  CORTE DE CAJA  |
                                                                     // ===================


                                       //  1.- Muestra lo cobrado hoy por forma de pago y el efectivo que falta entregar.

                                    //  2.- Cerrar corte: escribes el efectivo que contaste; la base calcula la diferencia.

                                               //  3.- En la tabla de cortes, diferencia en rojo = falta dinero.

  async function cargarCorte() {
    if (!puedeCobrar) return;
    try {
      const r = await api(`/cobros/resumen?sucursal_id=${Number($('corteSucursal').value)}`);
      const filas = Object.entries(FORMAS).map(([k, v]) => {
        const f = r.formas.find((x) => x.forma_pago === k);
        return `<div class="dato"><span>${v}</span><b>${esc(mxn(f ? f.total : 0))}</b></div>`;
      }).join('');
      $('resumen').innerHTML = filas + `<div class="dato fuerte"><span>Efectivo por entregar</span><b>${esc(mxn(r.efectivo_pendiente))}</b></div>`;
      $('btnCorte').disabled = !(r.efectivo_pendiente > 0);
      $('btnCorte').dataset.sistema = r.efectivo_pendiente;
    } catch (err) {
      avisar(err.message, true);
    }
  }

  async function cargarCortes() {
    const tb = $('tbCortes');
    try {
      const lista = await api(`/cobros/cortes?${new URLSearchParams({ fecha: $('filtroFecha').value })}`);
      if (!lista.length) {
        tb.innerHTML = '<tr><td colspan="6" class="vacio">No hay cortes este día</td></tr>';
        return;
      }
      tb.innerHTML = lista.map((c) => {
        const dif = Number(c.diferencia);
        return `
          <tr>
            <td>${esc(c.sucursal)}</td>
            <td>${esc(c.cajero)}</td>
            <td>${esc(c.turno || '—')}</td>
            <td>${esc(mxn(c.monto_sistema))}</td>
            <td>${esc(mxn(c.monto_fisico))}</td>
            <td class="${dif < 0 ? 'err' : ''}"><b>${dif > 0 ? '+' : ''}${esc(mxn(dif))}</b></td>
          </tr>`;
      }).join('');
    } catch (err) {
      tb.innerHTML = '<tr><td colspan="6" class="vacio">No se pudieron cargar los cortes</td></tr>';
      avisar(err.message, true);
    }
  }

  $('corteSucursal').addEventListener('change', cargarCorte);

  $('btnCorte').addEventListener('click', async () => {
    const fisicoTexto = $('corteFisico').value.trim();
    if (fisicoTexto === '' || !(Number(fisicoTexto) >= 0)) return avisar('Escribe el efectivo que contaste', true);
    const fisico = centavos(fisicoTexto) / 100;
    const sistema = Number($('btnCorte').dataset.sistema);
    if (!confirm(`¿Cerrar corte?\nSistema: ${mxn(sistema)}\nContado: ${mxn(fisico)}\nDiferencia: ${mxn(fisico - sistema)}`)) return;

    $('btnCorte').disabled = true;
    try {
      const body = { sucursal_id: Number($('corteSucursal').value), monto_fisico: fisico };
      if ($('corteTurno').value) body.turno = $('corteTurno').value;
      await api('/cobros/corte', { method: 'POST', body });
      avisar('Corte de caja guardado');
      $('corteFisico').value = '';
      refrescar();
    } catch (err) {
      avisar(err.message, true);
      cargarCorte();
    }
  });


                                                                       // ==============
                                                                       // |  ARRANQUE  |
                                                                       // ==============


                                          //  1.- refrescar() vuelve a pedir todo: pendientes, cobros, corte y cortes.

  function refrescar() {
    cargarPendientes();
    cargarCobros();
    cargarCorte();
    cargarCortes();
  }

  $('filtroFecha').addEventListener('change', refrescar);
  $('filtroSucursal').addEventListener('change', () => { cargarPendientes(); cargarCobros(); });
  $('btnHoy').addEventListener('click', () => { $('filtroFecha').value = hoy(); refrescar(); });

  $('filtroFecha').value = hoy();
  cargarCatalogos().then(refrescar);
}
