                                                                   // =======================
                                                                   // |  PANTALLA DE CITAS  |
                                                                   // =======================


                                                //  Agenda por día y médico, agendar citas nuevas y cancelarlas.
                                              //  Uso: se carga en pages/citas.html después de api.js y layout.js.


                                                                   // =======================
                                                                   // |  INICIO Y PERMISOS  |
                                                                   // =======================


                          //  1.- Director solo consulta; Recepción y Administrador también agendan y cancelan (igual que el backend).

if (iniciarLayout('citas')) {
  const puedeEditar = puede(['recepcion', 'administrador']);
  const $ = (id) => document.getElementById(id);
  const tbody = $('tbody');
  const panel = $('panelForm');
  const form = $('formCita');
  const pacientesEncontrados = new Map();

  if (puedeEditar) {
    $('btnNueva').hidden = false;
    $('thAcciones').textContent = 'Acciones';
  }


                                                                        // ============
                                                                        // |  FECHAS  |
                                                                        // ============


                                        //  1.- hoy() → fecha local en formato YYYY-MM-DD (sin desfase de zona horaria).

                                           //  2.- sumarMinutos('10:00', 30) → '10:30', para proponer la hora de fin.

  function hoy() {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }

  function sumarMinutos(hora, minutos) {
    const [h, m] = hora.split(':').map(Number);
    const total = Math.min(h * 60 + m + minutos, 23 * 60 + 59);
    return `${String(Math.floor(total / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`;
  }


                                                                       // ===============
                                                                       // |  CATÁLOGOS  |
                                                                       // ===============


                                                      //  1.- Médicos: vienen de /medicos (solo activos).

                //  2.- Sucursales: son las 3 que crea schema.sql. Si se agregan más, hay que sumarlas aquí (todavía no hay ruta de sucursales).

  const SUCURSALES = [{ id: 1, nombre: 'Centro' }, { id: 2, nombre: 'Norte' }, { id: 3, nombre: 'Poniente' }];

  async function cargarCatalogos() {
    try {
      const medicos = await api('/medicos');
      const opciones = medicos.map((m) => `<option value="${m.id}">${esc(m.nombre_completo)}${m.especialidad ? ' · ' + esc(m.especialidad) : ''}</option>`).join('');
      $('filtroMedico').innerHTML = '<option value="">Todos</option>' + opciones;
      $('c_medico').innerHTML = '<option value="">Elige un médico</option>' + opciones;
    } catch (err) {
      avisar(err.message, true);
    }
    $('c_sucursal').innerHTML = SUCURSALES.map((s) => `<option value="${s.id}">${s.nombre}</option>`).join('');
  }


                                                                     // ===================
                                                                     // |  CARGAR AGENDA  |
                                                                     // ===================


                                                     //  1.- Pide /citas con la fecha y el médico elegidos.

                              //  2.- Las canceladas se ven tachadas; solo las activas (agendada / confirmada) se pueden cancelar.

  async function cargar() {
    tbody.innerHTML = '<tr><td colspan="6" class="vacio">Cargando...</td></tr>';
    try {
      const q = new URLSearchParams({ fecha: $('filtroFecha').value });
      if ($('filtroMedico').value) q.set('medico_id', $('filtroMedico').value);
      const citas = await api(`/citas?${q}`);

      if (!citas.length) {
        tbody.innerHTML = '<tr><td colspan="6" class="vacio">No hay citas para este día</td></tr>';
        return;
      }

      tbody.innerHTML = citas.map((ci) => {
        const activa = ['agendada', 'confirmada'].includes(ci.estado);
        const estilo = ci.estado === 'cancelada' ? ' class="tachada"' : '';
        return `
          <tr>
            <td${estilo}><b>${esc(ci.hora_inicio.slice(0, 5))}</b> – ${esc(ci.hora_fin.slice(0, 5))}</td>
            <td${estilo}>${esc(ci.paciente)}</td>
            <td${estilo}>${esc(ci.medico)}</td>
            <td${estilo}>${esc(ci.sucursal)}</td>
            <td><span class="badge ${esc(ci.estado)}">${esc(ci.estado.replace('_', ' '))}</span></td>
            <td>${puedeEditar && activa ? `<button class="btn peligro chico" data-cancelar="${ci.id}">Cancelar</button>` : ''}</td>
          </tr>`;
      }).join('');
    } catch (err) {
      tbody.innerHTML = '<tr><td colspan="6" class="vacio">No se pudo cargar la agenda</td></tr>';
      avisar(err.message, true);
    }
  }

  $('filtroFecha').addEventListener('change', cargar);
  $('filtroMedico').addEventListener('change', cargar);
  $('btnHoy').addEventListener('click', () => { $('filtroFecha').value = hoy(); cargar(); });


                                                                     // ===================
                                                                     // |  CANCELAR CITA  |
                                                                     // ===================


                                                  //  1.- Pide confirmación y manda PATCH /citas/:id/cancelar.

                                          //  2.- La cita no se borra: queda como 'cancelada' y ese horario se libera.

  tbody.addEventListener('click', async (e) => {
    const id = e.target.dataset.cancelar;
    if (!id || !confirm('¿Cancelar esta cita?')) return;
    try {
      await api(`/citas/${id}/cancelar`, { method: 'PATCH' });
      avisar('Cita cancelada');
      cargar();
    } catch (err) {
      avisar(err.message, true);
    }
  });


                                                                    // =====================
                                                                    // |  BUSCAR PACIENTE  |
                                                                    // =====================


                                        //  1.- Mientras escribes, busca en /pacientes y llena la lista de sugerencias.

                                    //  2.- Cada sugerencia termina con (#ID) para saber exactamente qué paciente elegiste.

  buscadorPacientes($('c_paciente'), (p, etiqueta) => pacientesEncontrados.set(etiqueta, p.id));


                                                                      // ================
                                                                      // |  FORMULARIO  |
                                                                      // ================


                                       //  1.- Abre con la fecha de la agenda y la hora de fin 30 min después del inicio.

                                          //  2.- Al cambiar la hora de inicio, se propone la de fin automáticamente.

  function abrirForm() {
    form.reset();
    $('c_fecha').value = $('filtroFecha').value || hoy();
    $('c_inicio').value = '09:00';
    $('c_fin').value = '09:30';
    if ($('filtroMedico').value) $('c_medico').value = $('filtroMedico').value;
    panel.classList.add('abierto');
    $('c_paciente').focus();
  }

  $('btnNueva').addEventListener('click', abrirForm);
  $('btnCancelar').addEventListener('click', () => panel.classList.remove('abierto'));
  $('c_inicio').addEventListener('change', (e) => { if (e.target.value) $('c_fin').value = sumarMinutos(e.target.value, 30); });


                                                                        // =============
                                                                        // |  AGENDAR  |
                                                                        // =============


                                     //  1.- Revisa que todo esté lleno y que el paciente salga de la lista de sugerencias.

                        //  2.- Manda POST /citas. Si el médico ya tiene cita a esa hora, el backend responde 409 y se muestra el aviso.

                                           //  3.- Si sale bien: cierra el formulario y muestra la agenda de ese día.

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const pacienteId = pacientesEncontrados.get($('c_paciente').value.trim());
    const body = {
      paciente_id: pacienteId,
      medico_id: Number($('c_medico').value),
      sucursal_id: Number($('c_sucursal').value),
      fecha: $('c_fecha').value,
      hora_inicio: $('c_inicio').value,
      hora_fin: $('c_fin').value,
    };

    if (!pacienteId) return avisar('Elige un paciente de la lista de sugerencias', true);
    if (!body.medico_id) return avisar('Elige un médico', true);
    if (!body.fecha || !body.hora_inicio || !body.hora_fin) return avisar('Completa fecha y horas', true);
    if (body.hora_fin <= body.hora_inicio) return avisar('La hora de fin debe ser después del inicio', true);

    $('btnGuardar').disabled = true;
    try {
      await api('/citas', { method: 'POST', body });
      avisar('Cita agendada');
      panel.classList.remove('abierto');
      $('filtroFecha').value = body.fecha;
      cargar();
    } catch (err) {
      avisar(err.message, true);
    } finally {
      $('btnGuardar').disabled = false;
    }
  });


                                                                       // ==============
                                                                       // |  ARRANQUE  |
                                                                       // ==============


  $('filtroFecha').value = hoy();

                             //  //  - Si llega desde Inicio con ?nueva=1, abre el formulario de cita en cuanto cargan los médicos.

  cargarCatalogos().then(cargar).then(() => {
    if (puedeEditar && new URLSearchParams(location.search).has('nueva')) abrirForm();
  });
}
