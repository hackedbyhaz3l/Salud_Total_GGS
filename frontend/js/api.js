                                                                 // ===========================
                                                                 //  |  CONEXIÓN CON LA API  |
                                                                 // ===========================


                   //  1.- Todas las peticiones del frontend al backend pasan por aquí: manda el token, revisa la respuesta y renueva la sesión.
                                  //  2.- Uso: await api('/citas');  o  await api('/auth/login', { method: 'POST', body: {...} });




                                                                    // =====================
                                                                    //  |  CONFIGURACIÓN  |
                                                                    // =====================


             //  1.- API_URL → en local (Live Server, puerto 5500) apunta a localhost:3000; en producción usa '/api/v1' del mismo dominio (nginx).

                                       //  2.- LOGIN_URL → ruta al login; funciona igual desde index.html que desde pages/.

const API_URL = location.port === '5500' ? 'http://localhost:3000/api/v1' : '/api/v1';

const LOGIN_URL = location.pathname.includes('/pages/') ? '../index.html' : 'index.html';


                                                                   // =======================
                                                                   //  |  LLAMAR A LA API  |
                                                                   // =======================


                                          //  1.- Agrega el header Authorization: Bearer <token> si hay sesión.

                                          //  2.- Convierte el body a JSON y la respuesta de JSON a objeto.

                                         //  3.-  Si responde 401 (sesión vencida o revocada) borra la sesión y regresa al login.

                                         // 4.-  En el login NO, porque ahí el 401 significa "credenciales inválidas".

                                        //  - Si responde otro error, lo lanza con el mensaje del backend para mostrarlo en pantalla.

async function api(endpoint, { method = 'GET', body } = {}) {
  const token = localStorage.getItem('token');

  const headers = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;

  const res = await fetch(`${API_URL}${endpoint}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined
  });

  const data = await res.json().catch(() => ({}));

  if (res.status === 401 && endpoint !== '/auth/login') {
    localStorage.clear();
    location.href = LOGIN_URL;
    return;
  }

  if (!res.ok) {
    throw new Error(data.error || 'Error en la petición');
  }

  return data;
}


                                                                    // =====================
                                                                    //  |  RENOVAR TOKEN  |
                                                                    // =====================


                                       //  1.- El token dura 30 minutos; cada 25 minutos se pide uno nuevo a /auth/refresh.

                                             //  2.- Si falla la renovación, se cierra la sesión y regresa al login.

                                                    // 3.- Se activa desde dashboard.js con iniciarRefresh().

function iniciarRefresh() {
  setInterval(async () => {
    try {
      const data = await api('/auth/refresh', { method: 'POST' });
      if (data && data.token) localStorage.setItem('token', data.token);
    } catch {
      localStorage.clear();
      location.href = LOGIN_URL;
    }
  }, 25 * 60 * 1000);
}
