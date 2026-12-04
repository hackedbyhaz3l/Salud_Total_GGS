                                                                  // ========================
                                                                  // |  PANTALLA DE INICIO  |
                                                                  // ========================


                                 //  Resumen del día, accesos rápidos, agenda de hoy y módulos, todo según el rol del usuario.
                                            //  Uso: se carga en pages/dashboard.html después de api.js y layout.js.


iniciarLayout('inicio');

const $ = (id) => document.getElementById(id);
const rol = usuario.rol;

$('user').textContent = usuario.nombre || '';
$('rol').textContent = rol || '';
$('fechaHoy').textContent = new Date().toLocaleDateString('es-MX', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });


                                                                      // ================
                                                                      // |  UTILIDADES  |
                                                                      // ================


                                               //  1.- hoy() → fecha local YYYY-MM-DD.   mxn(1500) → '$1,500.00'.

                                  //  2.- tarjeta() → un indicador del día (mismo diseño que el Panel). 'alerta' = borde rojo.

function hoy() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

const mxn = (n) => Number(n || 0).toLocaleString('es-MX', { style: 'currency', currency: 'MXN' });

function tarjeta(titulo, valor, detalle = '', alerta = false) {
  return `<div class="kpi ${alerta ? 'alerta' : ''}"><span>${esc(titulo)}</span><b>${esc(valor)}</b>${detalle ? `<small>${esc(detalle)}</small>` : ''}</div>`;
}


                                                                    // =====================
                                                                    // |  RESUMEN DEL DÍA  |
                                                                    // =====================


                      //  1.- Cada indicador se pide solo si el rol tiene permiso (igual que el backend). Se piden todos al mismo tiempo.

                                                   //  2.- Si alguno falla, ese no se muestra y los demás sí.

                                            //  3.- La lista de citas de hoy también llena la tabla "Agenda de hoy".

const INDICADORES = [
  {
    roles: ['recepcion', 'administrador', 'director', 'medico'],
    pedir: () => api(`/citas?fecha=${hoy()}`),
    pintar: (citas) => {
      pintarAgenda(citas);
      const pendientes = citas.filter((c) => ['agendada', 'confirmada'].includes(c.estado)).length;
      const atendidas = citas.filter((c) => c.estado === 'atendida').length;
      const total = tarjeta(rol === 'medico' ? 'Mis citas de hoy' : 'Citas de hoy', citas.length, `${pendientes} pendientes · ${atendidas} atendidas`);
      return rol === 'medico' ? total + tarjeta('Por atender', pendientes, pendientes ? 'citas esperando consulta' : 'ninguna pendiente', pendientes > 0) : total;
    },
  },
  {
    roles: ['recepcion', 'administrador', 'director', 'medico'],
    pedir: () => api('/pacientes?limite=1'),
    pintar: (d) => tarjeta('Pacientes registrados', d.total ?? 0),
  },
  {
    roles: ['cajero', 'recepcion', 'administrador'],
    pedir: () => api(`/cobros/pendientes?fecha=${hoy()}`),
    pintar: (lista) => {
      if (rol === 'cajero') pintarPorCobrar(lista);
      return tarjeta('Por cobrar', lista.length, 'consultas sin pagar', lista.length > 0);
    },
  },
  {
    roles: ['cajero', 'recepcion', 'administrador', 'director'],
    pedir: () => api(`/cobros?fecha=${hoy()}`),
    pintar: (lista) => tarjeta(rol === 'cajero' ? 'Cobré hoy' : 'Cobrado hoy', mxn(lista.reduce((t, c) => t + Number(c.total), 0)), `${lista.length} cobros`),
  },
  {
    roles: ['cajero'],
    pedir: () => api(`/cobros/cortes?fecha=${hoy()}`),
    pintar: (lista) => {
      const dif = lista.reduce((t, x) => t + Number(x.diferencia), 0);
      return tarjeta('Cortes de hoy', lista.length, lista.length ? `diferencia ${mxn(dif)}` : 'aún sin corte', dif < 0);
    },
  },
  {
    roles: ['administrador', 'recepcion', 'director'],
    pedir: () => api('/inventario/insumos'),
    pintar: (lista) => {
      const alerta = lista.filter((i) => i.estado !== 'ok').length;
      return tarjeta('Insumos en alerta', alerta, 'bajos o agotados', alerta > 0);
    },
  },
  {
    roles: ['director', 'administrador'],
    pedir: () => api('/panel/resumen'),
    pintar: (d) => tarjeta('Ingresos del mes', mxn(d.mes.ingresos), `${d.mes.cobros} cobros`),
  },
];

async function cargarResumen() {
  const mios = INDICADORES.filter((x) => x.roles.includes(rol));
  $('kpis').innerHTML = mios.map(() => '<div class="kpi cargando"><span>Cargando...</span><b>—</b></div>').join('');
  const resultados = await Promise.allSettled(mios.map((x) => x.pedir()));
  $('kpis').innerHTML = resultados
    .map((r, i) => (r.status === 'fulfilled' ? mios[i].pintar(r.value) : ''))
    .join('');
}


                                                                     // ===================
                                                                     // |  AGENDA DE HOY  |
                                                                     // ===================


                              //  1.- Las citas de hoy ordenadas por hora (máximo 8). Las ya atendidas o canceladas van al final.

                                        //  2.- El Médico solo ve las suyas, por eso no se muestra la columna "Médico".

function pintarAgenda(citas) {
  $('secAgenda').hidden = false;
  const esMedico = rol === 'medico';
  $('thMedico').hidden = esMedico;
  $('verAgenda').href = esMedico ? 'consultas.html' : 'citas.html';

  const activas = (c) => (['agendada', 'confirmada'].includes(c.estado) ? 0 : 1);
  const lista = [...citas].sort((a, b) => activas(a) - activas(b) || a.hora_inicio.localeCompare(b.hora_inicio)).slice(0, 8);

  $('tbAgenda').innerHTML = lista.length ? lista.map((c) => `
    <tr>
      <td><b>${esc(c.hora_inicio.slice(0, 5))}</b></td>
      <td>${esc(c.paciente)}</td>
      ${esMedico ? '' : `<td>${esc(c.medico)}</td>`}
      <td><span class="badge ${esc(c.estado)}">${esc(c.estado.replace('_', ' '))}</span></td>
    </tr>`).join('') : `<tr><td colspan="4" class="vacio">No hay citas hoy</td></tr>`;
}


                                                                  // =========================
                                                                  // |  POR COBRAR (CAJERO)  |
                                                                  // =========================


                            //  1.- El Cajero no ve la agenda; en su lugar ve las consultas de hoy que faltan por cobrar (máximo 8).

function pintarPorCobrar(lista) {
  $('secCobrar').hidden = false;
  const hora = (f) => new Date(f).toLocaleTimeString('es-MX', { hour: '2-digit', minute: '2-digit' });
  $('tbCobrar').innerHTML = lista.length ? lista.slice(0, 8).map((c) => `
    <tr>
      <td><b>${esc(hora(c.fecha))}</b></td>
      <td>${esc(c.paciente)}</td>
      <td>${esc(c.medico)}</td>
      <td>${esc(c.sucursal)}</td>
    </tr>`).join('') : '<tr><td colspan="4" class="vacio">Todo cobrado por hoy</td></tr>';
}


                                                                    // =====================
                                                                    // |  ACCESOS RÁPIDOS  |
                                                                    // =====================


                                                      //  1.- Botones directos a lo que más usa cada rol.

                                //  2.- ?nuevo=1, ?nueva=1 y ?movimiento=1 abren el formulario de esa pantalla en cuanto carga.

const ATAJOS = [
  { roles: ['recepcion', 'administrador'], url: 'pacientes.html?nuevo=1', titulo: '+ Nuevo paciente', desc: 'Registrar un paciente' },
  { roles: ['recepcion', 'administrador'], url: 'citas.html?nueva=1', titulo: '+ Nueva cita', desc: 'Agendar con un médico' },
  { roles: ['medico'], url: 'consultas.html', titulo: 'Atender citas', desc: 'Tus citas de hoy' },
  { roles: ['medico'], url: 'consultas.html#expPaciente', titulo: 'Expedientes', desc: 'Historial de un paciente' },
  { roles: ['cajero', 'recepcion', 'administrador'], url: 'cobros.html', titulo: 'Cobrar', desc: 'Consultas por cobrar' },
  { roles: ['cajero', 'recepcion', 'administrador'], url: 'cobros.html#secCorte', titulo: 'Corte de caja', desc: 'Cerrar la caja del día' },
  { roles: ['recepcion', 'administrador'], url: 'inventario.html?movimiento=1', titulo: '+ Movimiento', desc: 'Entrada, salida o traspaso' },
  { roles: ['director', 'administrador'], url: 'panel.html', titulo: 'Panel', desc: 'Indicadores del mes' },
  { roles: ['director', 'administrador'], url: 'bitacora.html', titulo: 'Bitácora', desc: 'Quién hizo qué y logs' },
  { roles: ['director'], url: 'citas.html', titulo: 'Agenda', desc: 'Citas por día y médico' },
  { roles: ['director'], url: 'inventario.html', titulo: 'Inventario', desc: 'Existencias y caducidades' },
];

$('atajos').innerHTML = ATAJOS
  .filter((a) => a.roles.includes(rol))
  .map((a) => `<a class="atajo" href="${a.url}"><b>${a.titulo}</b><span>${a.desc}</span></a>`)
  .join('');


                                                                        // =============
                                                                        // |  MÓDULOS  |
                                                                        // =============


                                                    //  - Una tarjeta por cada módulo que el rol puede usar.

$('content').innerHTML = `<div class="cards">${
  MODULOS
    .filter((m) => m.id !== 'inicio' && puede(m.roles))
    .map((m) => m.listo
      ? `<a class="card-mod" href="${m.url}"><h3>${m.nombre}</h3><p>${m.desc}</p></a>`
      : `<div class="card-mod off"><h3>${m.nombre}</h3><p>Próximamente</p></div>`)
    .join('')
}</div>`;

cargarResumen();
