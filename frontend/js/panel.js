                                                                  // ========================
                                                                  // |  PANTALLA DEL PANEL  |
                                                                  // ========================


                                   //  Indicadores de hoy y del mes, gráfica de ingresos, comparativos, médicos e inventario.
                                              //  Uso: se carga en pages/panel.html después de api.js y layout.js.


if (iniciarLayout('panel')) {
  const $ = (id) => document.getElementById(id);
  const tip = $('tip');


                                                                      // ================
                                                                      // |  UTILIDADES  |
                                                                      // ================


                                   //  1.- mxn(1500) → '$1,500.00'.  mxnCorto(1500) → '$1.5 mil' (para el eje de la gráfica).

                                                          //  2.- fechaCorta('2026-10-15') → '15 oct'.

  const FORMAS = { efectivo: 'Efectivo', tarjeta_credito: 'Tarjeta crédito', tarjeta_debito: 'Tarjeta débito', transferencia: 'Transferencia' };
  const SUCURSALES = [{ id: 1, nombre: 'Centro' }, { id: 2, nombre: 'Norte' }, { id: 3, nombre: 'Poniente' }];

  const mxn = (n) => Number(n || 0).toLocaleString('es-MX', { style: 'currency', currency: 'MXN' });
  const mxnCorto = (n) => (n >= 1000 ? `$${(n / 1000).toLocaleString('es-MX', { maximumFractionDigits: 1 })} mil` : `$${Math.round(n)}`);
  const fechaCorta = (f) => new Date(`${f}T12:00:00`).toLocaleDateString('es-MX', { day: 'numeric', month: 'short' });
  const vacio = (cols, texto) => `<tr><td colspan="${cols}" class="vacio">${texto}</td></tr>`;


                                                                       // ==============
                                                                       // |  TARJETAS  |
                                                                       // ==============


                              //  1.- tarjeta(título, valor, detalle, clase) → un indicador grande con una línea de detalle abajo.

                                          //  2.- clase 'alerta' → borde rojo (ej. cuando falta dinero en los cortes).

  function tarjeta(titulo, valor, detalle = '', clase = '') {
    return `<div class="kpi ${clase}"><span>${esc(titulo)}</span><b>${esc(valor)}</b>${detalle ? `<small>${esc(detalle)}</small>` : ''}</div>`;
  }

  function pintarTarjetas(d) {
    const c = d.hoy.citas;
    $('kpisHoy').innerHTML = [
      tarjeta('Citas', c.total, `${c.pendientes} pendientes · ${c.atendidas} atendidas · ${c.canceladas} canceladas`),
      tarjeta('Consultas', d.hoy.consultas),
      tarjeta('Ingresos', mxn(d.hoy.ingresos)),
      tarjeta('Por cobrar', d.hoy.por_cobrar, 'consultas sin pagar', d.hoy.por_cobrar ? 'alerta' : ''),
    ].join('');

    const dif = d.mes.diferencia_cortes;
    $('kpisMes').innerHTML = [
      tarjeta('Ingresos', mxn(d.mes.ingresos), `${d.mes.cobros} cobros`),
      tarjeta('Ticket promedio', mxn(d.mes.ticket_promedio)),
      tarjeta('Consultas', d.mes.consultas),
      tarjeta('Pacientes nuevos', d.mes.pacientes_nuevos),
      tarjeta('Diferencia en cortes', `${dif > 0 ? '+' : ''}${mxn(dif)}`, `${d.mes.cortes} cortes`, dif < 0 ? 'alerta' : ''),
    ].join('');
  }


                                                                  // =========================
                                                                  // |  GRÁFICA DE INGRESOS  |
                                                                  // =========================


                                    //  1.- Una barra por día (30 días). La altura es proporcional al día con más ingresos.

                                          //  2.- Líneas guía en 0, la mitad y el máximo, con su valor a la izquierda.

                         //  3.- Al pasar el mouse (o con Tab) sale el globo con la fecha y el monto. También se puede ver como tabla.

  function pintarGrafica(dias) {
    const max = Math.max(...dias.map((d) => d.total), 1);
    const guias = [1, 0.5, 0].map((p) => `<div class="guia" data-abajo="${p * 100}"><span>${esc(mxnCorto(max * p))}</span></div>`).join('');
    const barras = dias.map((d) => {
      const alto = d.total ? Math.max((d.total / max) * 100, 1.5) : 0;
      return `<div class="col" tabindex="0" data-tip="${esc(fechaCorta(d.dia))} · ${esc(mxn(d.total))}" aria-label="${esc(fechaCorta(d.dia))}: ${esc(mxn(d.total))}">
                <div class="barra" data-alto="${alto}"></div>
              </div>`;
    }).join('');
    $('barras').innerHTML = guias + `<div class="cols">${barras}</div>`;

    $('ejeX').innerHTML = dias.map((d, i) => `<span>${i % 5 === 0 || i === dias.length - 1 ? esc(fechaCorta(d.dia)) : ''}</span>`).join('');
    $('tbDias').innerHTML = [...dias].reverse().map((d) => `<tr><td>${esc(fechaCorta(d.dia))}</td><td>${esc(mxn(d.total))}</td></tr>`).join('');
  }

  function mostrarTip(e) {
    const col = e.target.closest('[data-tip]');
    if (!col) return (tip.hidden = true);
    tip.textContent = col.dataset.tip;
    tip.hidden = false;
    const r = col.getBoundingClientRect();
    const x = Math.min(Math.max(r.left + r.width / 2 - tip.offsetWidth / 2, 8), window.innerWidth - tip.offsetWidth - 8);
    tip.style.left = `${x}px`;
    tip.style.top = `${r.top + window.scrollY - tip.offsetHeight - 8}px`;
  }

  $('barras').addEventListener('mouseover', mostrarTip);
  $('barras').addEventListener('focusin', mostrarTip);
  $('barras').addEventListener('mouseleave', () => (tip.hidden = true));
  $('barras').addEventListener('focusout', () => (tip.hidden = true));


                                                                  // =========================
                                                                  // |  BARRAS HORIZONTALES  |
                                                                  // =========================


                            //  1.- barrasH(lista, etiqueta, valor, formato) → una fila por elemento: nombre, barra y valor escrito.

                           //  2.- La barra más larga es el valor más alto; el valor siempre va escrito (no depende solo del tamaño).

  function barrasH(lista, etiqueta, valor, formato) {
    if (!lista.length) return '<p class="vacio">Sin datos este mes</p>';
    const max = Math.max(...lista.map(valor), 1);
    return lista.map((x) => `
      <div class="hbar" title="${esc(etiqueta(x))}: ${esc(formato(valor(x)))}">
        <span class="hbar-nombre">${esc(etiqueta(x))}</span>
        <div class="hbar-pista"><div class="hbar-barra" data-ancho="${(valor(x) / max) * 100}"></div></div>
        <b>${esc(formato(valor(x)))}</b>
      </div>`).join('');
  }


                                                                        // ============
                                                                        // |  TABLAS  |
                                                                        // ============


                             //  1.- Médicos: consultas, ingresos de sus consultas y comisión estimada (ingresos × su porcentaje).

                              //  2.- Inventario: lo que está en o debajo del mínimo (rojo si ya no hay) y los lotes por caducar.

  function pintarMedicos(lista) {
    $('tbMedicos').innerHTML = lista.length ? lista.map((m) => `
      <tr>
        <td><b>${esc(m.medico)}</b></td>
        <td>${esc(m.especialidad || '—')}</td>
        <td>${esc(m.consultas)}</td>
        <td>${esc(mxn(m.ingresos))}</td>
        <td>${esc(mxn(m.comision))} <span class="muted">(${esc(m.comision_pct)}%)</span></td>
      </tr>`).join('') : vacio(5, 'Sin consultas este mes');
  }

  async function cargarInventario(q) {
    try {
      const inv = await api(`/panel/inventario-critico?${q}`);
      $('tbStock').innerHTML = inv.stock_bajo.length ? inv.stock_bajo.map((i) => `
        <tr>
          <td>${esc(i.nombre)}</td>
          <td>${esc(i.sucursal)}</td>
          <td class="${i.existencia === 0 ? 'err' : ''}"><b>${esc(i.existencia)}</b> ${esc(i.unidad_medida || '')}</td>
          <td>${esc(i.stock_minimo)}</td>
        </tr>`).join('') : vacio(4, 'Todo el inventario está arriba del mínimo');

      $('tbCaducan').innerHTML = inv.por_caducar.length ? inv.por_caducar.map((l) => `
        <tr>
          <td>${esc(l.nombre)}${l.lote ? ` <span class="muted">${esc(l.lote)}</span>` : ''}</td>
          <td>${esc(l.sucursal)}</td>
          <td>${esc(l.cantidad)}</td>
          <td class="err"><b>${esc(fechaCorta(l.fecha_caducidad))}</b></td>
        </tr>`).join('') : vacio(4, 'Nada por caducar');
    } catch (err) {
      avisar(err.message, true);
    }
  }


                                                                 // ===========================
                                                                 // |  TAMAÑOS DE LAS BARRAS  |
                                                                 // ===========================


                             //  1.- Las barras guardan su tamaño en data-alto, data-ancho y data-abajo, y aquí se aplican con JS.

                   //  2.- Así el HTML no lleva style="..." y la CSP puede bloquear estilos en línea (defensa contra inyección de HTML/CSS).

  function aplicarTamaños() {
    document.querySelectorAll('[data-alto]').forEach((e) => { e.style.height = `${Number(e.dataset.alto)}%`; });
    document.querySelectorAll('[data-ancho]').forEach((e) => { e.style.width = `${Number(e.dataset.ancho)}%`; });
    document.querySelectorAll('[data-abajo]').forEach((e) => { e.style.bottom = `${Number(e.dataset.abajo)}%`; });
  }


                                                                     // ==================
                                                                     // |  CARGAR PANEL  |
                                                                     // ==================


                                 //  1.- Pide /panel/resumen y /panel/inventario-critico con la sucursal elegida, y pinta todo.

                                          //  2.- Botón Actualizar → vuelve a pedir los datos (no se actualiza solo).

  async function cargar() {
    const q = new URLSearchParams();
    if ($('filtroSucursal').value) q.set('sucursal_id', $('filtroSucursal').value);
    $('btnActualizar').disabled = true;
    try {
      const d = await api(`/panel/resumen?${q}`);
      pintarTarjetas(d);
      pintarGrafica(d.ingresos_diarios);
      $('porSucursal').innerHTML = barrasH(d.por_sucursal, (x) => x.nombre, (x) => x.total, mxn);
      $('formasPago').innerHTML = barrasH(d.formas_pago, (x) => FORMAS[x.forma_pago] || x.forma_pago, (x) => x.total, mxn);
      $('especialidades').innerHTML = barrasH(d.especialidades, (x) => x.especialidad, (x) => x.consultas, String);
      pintarMedicos(d.medicos);
      aplicarTamaños();
    } catch (err) {
      avisar(err.message, true);
    } finally {
      $('btnActualizar').disabled = false;
    }
    cargarInventario(q);
  }


                                                                       // ==============
                                                                       // |  ARRANQUE  |
                                                                       // ==============


  $('fechaHoy').textContent = new Date().toLocaleDateString('es-MX', { weekday: 'long', day: 'numeric', month: 'long' });
  $('filtroSucursal').innerHTML = '<option value="">Todas</option>' + SUCURSALES.map((s) => `<option value="${s.id}">${s.nombre}</option>`).join('');
  $('filtroSucursal').addEventListener('change', cargar);
  $('btnActualizar').addEventListener('click', cargar);
  cargar();
}
