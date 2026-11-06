                                                                 // ===========================
                                                                 // |  PANTALLA DE CONSULTAS  |
                                                                 // ===========================


                           //  Para el Médico: sus citas del día, registrar consultas (con receta y estudio) y consultar expedientes.
                                            //  Uso: se carga en pages/consultas.html después de api.js y layout.js.


                                                                        // ============
                                                                        // |  INICIO  |
                                                                        // ============


                                            //  1.- Solo el Médico entra (layout.js regresa a los demás al inicio).

                                      //  2.- El backend además aplica RLS: el médico solo ve y escribe en SUS consultas.

if (iniciarLayout('consultas')) {
  const $ = (id) => document.getElementById(id);
  const panel = $('panelForm');
  const form = $('formConsulta');
  const pacientesEncontrados = new Map();
  let citaActual = null;

  const SUCURSALES = [{ id: 1, nombre: 'Centro' }, { id: 2, nombre: 'Norte' }, { id: 3, nombre: 'Poniente' }];
  $('k_sucursal').innerHTML = SUCURSALES.map((s) => `<option value="${s.id}">${s.nombre}</option>`).join('');

  function hoy() {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }

  function fechaBonita(iso) {
    return new Date(iso).toLocaleString('es-MX', { dateStyle: 'medium', timeStyle: 'short' });
  }


                                                                       // ===============
                                                                       // |  MIS CITAS  |
                                                                       // ===============


                               //  1.- Pide /citas de la fecha elegida; el backend solo regresa las del médico que inició sesión.

                                              //  2.- Las citas activas tienen botón Atender; las atendidas ya no.

  async function cargarCitas() {
    const tbody = $('tbodyCitas');
    tbody.innerHTML = '<tr><td colspan="5" class="vacio">Cargando...</td></tr>';
    try {
      const citas = await api(`/citas?${new URLSearchParams({ fecha: $('filtroFecha').value })}`);
      if (!citas.length) {
        tbody.innerHTML = '<tr><td colspan="5" class="vacio">No tienes citas este día</td></tr>';
        return;
      }
      tbody.innerHTML = citas.map((ci) => {
        const activa = ['agendada', 'confirmada'].includes(ci.estado);
        return `
          <tr>
            <td><b>${esc(ci.hora_inicio.slice(0, 5))}</b> – ${esc(ci.hora_fin.slice(0, 5))}</td>
            <td>${esc(ci.paciente)}</td>
            <td>${esc(ci.sucursal)}</td>
            <td><span class="badge ${esc(ci.estado)}">${esc(ci.estado.replace('_', ' '))}</span></td>
            <td>${activa ? `<button class="btn chico" data-atender='${esc(JSON.stringify({ id: ci.id, paciente_id: ci.paciente_id, paciente: ci.paciente, sucursal_id: ci.sucursal_id }))}'>Atender</button>` : ''}</td>
          </tr>`;
      }).join('');
    } catch (err) {
      tbody.innerHTML = '<tr><td colspan="5" class="vacio">No se pudieron cargar tus citas</td></tr>';
      avisar(err.message, true);
    }
  }

  $('filtroFecha').addEventListener('change', cargarCitas);
  $('btnHoy').addEventListener('click', () => { $('filtroFecha').value = hoy(); cargarCitas(); });


                                                                    // =====================
                                                                    // |  BUSCAR PACIENTE  |
                                                                    // =====================


                                      //  1.- Mismo buscador para el formulario (consulta sin cita) y para el expediente.

                                    //  2.- Cada sugerencia termina con (#ID) para saber exactamente qué paciente elegiste.

  const guardar = (p, etiqueta) => pacientesEncontrados.set(etiqueta, { id: p.id, nombre: p.nombre_completo });

  buscadorPacientes($('k_paciente'), guardar);
  buscadorPacientes($('expPaciente'), (p, etiqueta) => {
    guardar(p, etiqueta);
    cargarExpediente(p.id, p.nombre_completo);
  });


                                                                   // ======================
                                                                   // |  ABRIR FORMULARIO  |
                                                                   // ======================


                                  //  1.- Desde una cita: el paciente y la sucursal vienen de la cita (no se pueden cambiar).

                                                    //  2.- Sin cita: se elige el paciente con el buscador.

  function abrirForm(cita = null) {
    form.reset();
    citaActual = cita;
    $('campoPaciente').hidden = Boolean(cita);
    $('tituloForm').textContent = cita ? `Consulta · ${cita.paciente}` : 'Consulta sin cita';
    if (cita) $('k_sucursal').value = cita.sucursal_id;
    panel.classList.add('abierto');
    panel.scrollIntoView({ behavior: 'smooth' });
  }

  function cerrarForm() {
    panel.classList.remove('abierto');
    citaActual = null;
  }

  $('btnSinCita').addEventListener('click', () => abrirForm());
  $('btnCancelar').addEventListener('click', cerrarForm);
  $('tbodyCitas').addEventListener('click', (e) => {
    if (e.target.dataset.atender) abrirForm(JSON.parse(e.target.dataset.atender));
  });


                                                                   // ======================
                                                                   // |  GUARDAR CONSULTA  |
                                                                   // ======================


                                  //  1.- POST /consultas con los datos llenos (los vacíos no se mandan; números como número).

                                               //  2.- Si viene de una cita, el backend la marca como 'atendida'.

                         //  3.- Si hay receta → POST /consultas/:id/receta.   Si hay enlace de estudio → POST /consultas/:id/estudios.

                                              //  4.- Al terminar muestra el expediente actualizado del paciente.

  form.addEventListener('submit', async (e) => {
    e.preventDefault();

    let paciente;
    if (citaActual) paciente = { id: citaActual.paciente_id, nombre: citaActual.paciente };
    else paciente = pacientesEncontrados.get($('k_paciente').value.trim());
    if (!paciente) return avisar('Elige un paciente de la lista de sugerencias', true);

    const body = { paciente_id: paciente.id, sucursal_id: Number($('k_sucursal').value) };
    if (citaActual) body.cita_id = citaActual.id;

    const textos = { motivo: 'k_motivo', presion_arterial: 'k_presion', diagnostico: 'k_diagnostico', tratamiento: 'k_tratamiento', notas: 'k_notas' };
    for (const [campo, id] of Object.entries(textos)) {
      const valor = $(id).value.trim();
      if (valor) body[campo] = valor;
    }
    if ($('k_peso').value)  body.peso_kg  = Number($('k_peso').value);
    if ($('k_talla').value) body.talla_cm = Number($('k_talla').value);

    const receta = $('k_receta').value.trim();
    const estudioUrl = $('k_estudioUrl').value.trim();
    const estudioTipo = $('k_estudioTipo').value.trim();

    $('btnGuardar').disabled = true;
    try {
      const consulta = await api('/consultas', { method: 'POST', body });
      if (receta) await api(`/consultas/${consulta.id}/receta`, { method: 'POST', body: { contenido: receta } });
      if (estudioUrl) await api(`/consultas/${consulta.id}/estudios`, { method: 'POST', body: estudioTipo ? { tipo: estudioTipo, archivo_url: estudioUrl } : { archivo_url: estudioUrl } });

      avisar('Consulta guardada');
      cerrarForm();
      cargarCitas();
      $('expPaciente').value = `${paciente.nombre} (#${paciente.id})`;
      pacientesEncontrados.set($('expPaciente').value, paciente);
      cargarExpediente(paciente.id, paciente.nombre);
    } catch (err) {
      avisar(err.message, true);
    } finally {
      $('btnGuardar').disabled = false;
    }
  });


                                                                      // ================
                                                                      // |  EXPEDIENTE  |
                                                                      // ================


                       //  1.- GET /pacientes/:id/expediente → consultas del paciente con su receta, de la más reciente a la más antigua.

                                                   //  2.- Todo el texto se escapa (esc) antes de mostrarse.

  async function cargarExpediente(id, nombre) {
    const caja = $('expediente');
    caja.innerHTML = '<p class="vacio">Cargando...</p>';
    try {
      const consultas = await api(`/pacientes/${id}/expediente`);
      if (!consultas.length) {
        caja.innerHTML = `<p class="vacio">${esc(nombre)} no tiene consultas contigo</p>`;
        return;
      }
      const dato = (etiqueta, valor) => valor ? `<p><b>${etiqueta}:</b> ${esc(valor)}</p>` : '';
      caja.innerHTML = consultas.map((k) => {
        const signos = [k.peso_kg && `${Number(k.peso_kg)} kg`, k.talla_cm && `${Number(k.talla_cm)} cm`, k.presion_arterial && `PA ${k.presion_arterial}`].filter(Boolean).join(' · ');
        return `
          <article class="exp-item">
            <header><b>${esc(fechaBonita(k.fecha))}</b>${signos ? `<span>${esc(signos)}</span>` : ''}</header>
            ${dato('Motivo', k.motivo)}
            ${dato('Diagnóstico', k.diagnostico)}
            ${dato('Tratamiento', k.tratamiento)}
            ${dato('Notas', k.notas)}
            ${k.receta ? `<div class="receta"><b>Receta</b><p>${esc(k.receta)}</p>
              <button class="btn chico" data-pdf="${Number(k.receta_id)}">Descargar PDF</button></div>` : ''}
          </article>`;
      }).join('');
    } catch (err) {
      caja.innerHTML = '<p class="vacio">No se pudo cargar el expediente</p>';
      avisar(err.message, true);
    }
  }



                                                                   // ======================
                                                                   // |  PDF DE LA RECETA  |
                                                                   // ======================


                      //  1.- El botón "Descargar PDF" pide GET /consultas/recetas/:id/pdf con el token y lo descarga como receta-ID.pdf.

                 //  2.- Se descarga (no se abre en pestaña) para que funcione con la CSP estricta de producción y sin bloqueador de ventanas.

                                                    //  3.- Desde Descargas se abre para imprimir o guardar.

  $('expediente').addEventListener('click', async (e) => {
    const id = e.target.dataset.pdf;
    if (!id) return;
    e.target.disabled = true;
    try {
      const res = await fetch(`${API_URL}/consultas/recetas/${Number(id)}/pdf`, {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` },
      });
      if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error || 'No se pudo generar el PDF');
      const url = URL.createObjectURL(await res.blob());
      Object.assign(document.createElement('a'), { href: url, download: `receta-${Number(id)}.pdf` }).click();
      setTimeout(() => URL.revokeObjectURL(url), 60000);
      avisar('Receta descargada');
    } catch (err) {
      avisar(err.message, true);
    } finally {
      e.target.disabled = false;
    }
  });


                                                                       // ==============
                                                                       // |  ARRANQUE  |
                                                                       // ==============


  $('filtroFecha').value = hoy();
  cargarCitas();
}
