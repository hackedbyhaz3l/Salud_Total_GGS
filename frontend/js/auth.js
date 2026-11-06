                                                                        // =============
                                                                        //  |  LOGIN  |
                                                                        // =============


                              //  1.- Controla el formulario de inicio de sesión: valida los datos, llama a la API y guarda la sesión.
                                                       //  2.- Uso: se carga en index.html después de api.js




                                                                      // =================
                                                                      //  |  ELEMENTOS  |
                                                                      // =================


                                                  // 1.- Referencias a cada parte del formulario en index.html.

const form = document.getElementById('loginForm');
const emailInput = document.getElementById('email');
const passInput = document.getElementById('password');
const toggleBtn = document.getElementById('passwordToggle');
const loginBtn = document.getElementById('loginBtn');
const msg = document.getElementById('msg');
const success = document.getElementById('successMessage');


                                                              // ================================
                                                              //  |  VER / OCULTAR CONTRASEÑA  |
                                                              // ================================


                                        // 2.- Cambia el campo entre texto y contraseña, y el botón entre VER y OCULTAR.

toggleBtn.addEventListener('click', () => {
  const oculto = passInput.type === 'password';
  passInput.type = oculto ? 'text' : 'password';
  toggleBtn.textContent = oculto ? 'OCULTAR' : 'VER';
});


                                                                     // ==================
                                                                     //  |  VALIDACIÓN  |
                                                                     // ==================


                                     // 1.- setError → muestra el mensaje debajo del campo y lo pinta en rojo (o lo limpia).

                                                    // 2.- validar → revisa antes de mandar nada al servidor:

                                                       // 3.- Correo: obligatorio y con formato válido.

                                       // 4.- Contraseña: obligatoria y de mínimo 8 caracteres (igual que el backend).

function setError(input, texto) {
  const group = input.closest('.form-group');
  document.getElementById(`${input.id}Error`).textContent = texto;
  group.classList.toggle('error', Boolean(texto));
}

function validar() {
  const email = emailInput.value.trim();
  const pass = passInput.value;
  let ok = true;

  if (!email) { setError(emailInput, 'El correo es obligatorio'); ok = false; }
  else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { setError(emailInput, 'Correo no válido'); ok = false; }
  else setError(emailInput, '');

  if (!pass) { setError(passInput, 'La contraseña es obligatoria'); ok = false; }
  else if (pass.length < 8) { setError(passInput, 'Mínimo 8 caracteres'); ok = false; }
  else setError(passInput, '');

  return ok;
}


                                                                   // =======================
                                                                   //  |  LIMPIAR ERRORES  |
                                                                   // =======================


                                         // 1.- En cuanto el usuario vuelve a escribir, se quita el error de ese campo.

[emailInput, passInput].forEach((input) =>
  input.addEventListener('input', () => setError(input, ''))
);


                                                                    // ====================
                                                                    //  |  ENVIAR LOGIN  |
                                                                    // ====================


                                                   //  1.- Evita que la página se recargue y valida los campos.

                                                  //  2.- Bloquea el botón y muestra el loader mientras espera.

                                //  3.- Si entra: guarda el token y el usuario en localStorage, muestra el ✓ y manda al dashboard.

                              //  4.- Si falla: muestra el error del servidor (o "No se pudo conectar" si el backend está apagado).

                                                      //  5.- Al final siempre vuelve a habilitar el botón.

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  msg.textContent = '';

  if (!validar()) return;

  loginBtn.classList.add('loading');
  loginBtn.disabled = true;

  try {
    const data = await api('/auth/login', {
      method: 'POST',
      body: { email: emailInput.value.trim(), password: passInput.value }
    });

    localStorage.setItem('token', data.token);
    localStorage.setItem('usuario', JSON.stringify(data.usuario));

    form.style.display = 'none';
    success.classList.add('show');
    setTimeout(() => (location.href = 'pages/dashboard.html'), 1200);

  } catch (err) {
    msg.textContent = err.message === 'Failed to fetch'
      ? 'No se pudo conectar con el servidor'
      : err.message;
  } finally {
    loginBtn.classList.remove('loading');
    loginBtn.disabled = false;
  }
});
