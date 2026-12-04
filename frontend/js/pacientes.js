                                                                 // ===========================
                                                                 // |  PANTALLA DE PACIENTES  |
                                                                 // ===========================


                                             //  Lista con búsqueda y paginación, registro y edición de pacientes.
                                            //  Uso: se carga en pages/pacientes.html después de api.js y layout.js.


                                                                   // =======================
                                                                   // |  INICIO Y PERMISOS  |
                                                                   // =======================


                                           //  1.- Si el rol no puede ver pacientes, layout.js lo regresa al inicio.

                                    //  2.- Solo Recepción y Administrador pueden registrar y editar (igual que el backend).

if (iniciarLayout('pacientes')) {
  const puedeEditar = puede(['recepcion', 'administrador']);
  const LIMITE = 10;
  let pagina = 1;
  let buscar = '';
  let editandoId = null;

  const tbody = document.getElementById('tbody');
  const panel = document.getElementById('panelForm');
  const form = document.getElementById('formPaciente');
  const $ = (id) => document.getElementById(id);

  if (puedeEditar) {
    $('btnNuevo').hidden = false;
    $('thAcciones').textContent = 'Acciones';
  }


                                                                     // ==================
                                                                     // |  CARGAR LISTA  |
                                                                     // ==================


                                                  //  1.- Pide /pacientes con la búsqueda y la página actual.

                                           //  2.- Pinta la tabla escapando el texto (esc) y actualiza la paginación.

  async function cargar() {
    tbody.innerHTML = '<tr><td colspan="6" class="vacio">Cargando...</td></tr>';
    try {
      const q = new URLSearchParams({ pagina, limite: LIMITE });
      if (buscar) q.set('buscar', buscar);
      const data = await api(`/pacientes?${q}`);

      if (!data.pacientes.length) {
        tbody.innerHTML = `<tr><td colspan="6" class="vacio">${buscar ? 'Sin resultados' : 'Todavía no hay pacientes'}</td></tr>`;
      } else {
        const sexos = { M: 'Masculino', F: 'Femenino', O: 'Otro' };
        tbody.innerHTML = data.pacientes.map((p) => `
          <tr>
            <td><b>${esc(p.nombre_completo)}</b></td>
            <td>${esc(p.fecha_nacimiento || '—')}</td>
            <td>${esc(sexos[p.sexo] || '—')}</td>
            <td>${esc(p.telefono || '—')}</td>
            <td>${esc(p.email || '—')}</td>
            <td>${puedeEditar ? `<button class="btn sec chico" data-editar="${p.id}">Editar</button>` : ''}</td>
          </tr>`).join('');
      }

      const paginas = Math.max(1, Math.ceil(data.total / LIMITE));
      $('infoPagina').textContent = `Página ${pagina} de ${paginas} · ${data.total} pacientes`;
      $('btnAnt').disabled = pagina <= 1;
      $('btnSig').disabled = pagina >= paginas;
    } catch (err) {
      tbody.innerHTML = '<tr><td colspan="6" class="vacio">No se pudo cargar la lista</td></tr>';
      avisar(err.message, true);
    }
  }


                                                                   // ======================
                                                                   // |  BUSCAR Y PAGINAR  |
                                                                   // ======================


                                   //  1.- La búsqueda espera 300 ms después de que dejas de escribir para no saturar la API.

                                                          //  2.- Al buscar se regresa a la página 1.

  let temporizador;
  $('buscar').addEventListener('input', (e) => {
    clearTimeout(temporizador);
    temporizador = setTimeout(() => {
      buscar = e.target.value.trim();
      pagina = 1;
      cargar();
    }, 300);
  });

  $('btnAnt').addEventListener('click', () => { pagina--; cargar(); });
  $('btnSig').addEventListener('click', () => { pagina++; cargar(); });


                                                                      // ================
                                                                      // |  FORMULARIO  |
                                                                      // ================


                                    //  1.- abrirForm() sin paciente = registrar; con paciente = editar (llena los campos).

                                         //  2.- Los campos vacíos no se mandan: el backend los toma como no enviados.

  const CAMPOS = { nombre_completo: 'f_nombre', fecha_nacimiento: 'f_nacimiento', sexo: 'f_sexo', telefono: 'f_telefono', email: 'f_email', direccion: 'f_direccion' };

  function abrirForm(paciente = null) {
    editandoId = paciente ? paciente.id : null;
    $('tituloForm').textContent = paciente ? 'Editar paciente' : 'Nuevo paciente';
    for (const [campo, id] of Object.entries(CAMPOS)) $(id).value = paciente?.[campo] || '';
    panel.classList.add('abierto');
    $('f_nombre').focus();
  }

  function cerrarForm() {
    panel.classList.remove('abierto');
    form.reset();
    editandoId = null;
  }

  $('btnNuevo').addEventListener('click', () => abrirForm());
  $('btnCancelar').addEventListener('click', cerrarForm);

  tbody.addEventListener('click', async (e) => {
    const id = e.target.dataset.editar;
    if (!id) return;
    try {
      abrirForm(await api(`/pacientes/${id}`));
    } catch (err) {
      avisar(err.message, true);
    }
  });


                                                                        // =============
                                                                        // |  GUARDAR  |
                                                                        // =============


                                            //  1.- POST /pacientes para registrar o PUT /pacientes/:id para editar.

                                             //  2.- Si sale bien: avisa, cierra el formulario y recarga la lista.

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const body = {};
    for (const [campo, id] of Object.entries(CAMPOS)) {
      const valor = $(id).value.trim();
      if (valor) body[campo] = valor;
    }
    if (!body.nombre_completo) return avisar('El nombre es obligatorio', true);

    $('btnGuardar').disabled = true;
    try {
      if (editandoId) {
        await api(`/pacientes/${editandoId}`, { method: 'PUT', body });
        avisar('Paciente actualizado');
      } else {
        await api('/pacientes', { method: 'POST', body });
        avisar('Paciente registrado');
      }
      cerrarForm();
      cargar();
    } catch (err) {
      avisar(err.message, true);
    } finally {
      $('btnGuardar').disabled = false;
    }
  });

                                     //  //  - Si llega desde Inicio con ?nuevo=1, abre el formulario de registro directo.

  cargar();
  if (puedeEditar && new URLSearchParams(location.search).has('nuevo')) abrirForm();
}
