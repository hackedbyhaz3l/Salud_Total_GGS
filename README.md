# Salud Total — Sistema de Clínicas

<p align="center">
  <img src="https://img.shields.io/badge/Node.js-20-339933?logo=node.js&logoColor=white" alt="Node.js 20">
  <img src="https://img.shields.io/badge/Express-4-000000?logo=express&logoColor=white" alt="Express 4">
  <img src="https://img.shields.io/badge/PostgreSQL-16-4169E1?logo=postgresql&logoColor=white" alt="PostgreSQL 16">
  <img src="https://img.shields.io/badge/Docker-Compose-2496ED?logo=docker&logoColor=white" alt="Docker Compose">
  <img src="https://img.shields.io/badge/Nginx-TLS-009639?logo=nginx&logoColor=white" alt="Nginx">
  <img src="https://img.shields.io/badge/JWT-HS256-000000?logo=jsonwebtokens&logoColor=white" alt="JWT">
  <img src="https://img.shields.io/badge/npm%20audit-0%20vulnerabilidades-brightgreen" alt="npm audit">
</p>

Sistema web para administrar las clínicas de **Salud Total**, que son citas, pacientes, consultas, cobros e inventario, con control de acceso por roles y una infraestructura endurecida (hardened) desde el diseño.

Lo armamos con herramientas 100% gratuitas y pensando en seguridad primero: la base de datos y la API nunca quedan expuestas a internet, todo pasa por Nginx con TLS, y fail2ban banea a quien intente abusar del sistema.

## Inicio rápido

Para levantarlo en tu compu con datos de prueba (Windows, PowerShell, con **Docker Desktop** abierto):

```powershell
git clone https://github.com/hackedbyhaz3l/Salud_Total_GGS.git
cd Salud_Total_GGS
Set-Content .env "POSTGRES_PASSWORD=postgres_dev_local"
Copy-Item backend/.env.local.example backend/.env
docker compose up -d --build
docker compose ps
```

Cuando `db` y `backend` salgan **healthy**, abre `frontend/index.html` con **Live Server** (VS Code) y entra con `admin@saludtotal.com` / `SaludTotal2026`.

> Los valores de `backend/.env.local.example` son **solo de prueba**. Para producción usa `backend/.env.example` con secretos nuevos.

---

## Índice

1. [Stack](#stack)

2. [Estructura del proyecto](#estructura-del-proyecto)

3. [Roles del sistema](#roles-del-sistema)

4. [Arranque en local (desarrollo)](#arranque-en-local-desarrollo)

5. [Despliegue en servidor (producción)](#despliegue-en-servidor-producción)

6. [API](#api)

7. [Seguridad](#seguridad)

8. [Bitácora y logs](#bitácora-y-logs)

9. [Comandos útiles](#comandos-útiles)

10. [Problemas comunes](#problemas-comunes)


## Stack


```text
|-------------------|------------------------------------------------------|
|       Capa        |                      Tecnología                      |
|-------------------|------------------------------------------------------|
|     Frontend      |   HTML, CSS y JavaScript puro diseño minimalista.    |
|-------------------|------------------------------------------------------|
|      Backend      |               Node.js 20 + Express 4.                |
|-------------------|------------------------------------------------------|
|   Base de datos   |                    PostgreSQL 16.                    |
|-------------------|------------------------------------------------------|
|       Auth        |   JWT (30 min, con refresh y revocación) + bcrypt.   |
|-------------------|------------------------------------------------------|
|    Validación     |                         Zod.                         |
|-------------------|------------------------------------------------------|
|   Contenedores    |               Docker + Docker Compose.               |
|-------------------|------------------------------------------------------|
|    Proxy / TLS    |           Nginx + Certbot (Let's Encrypt).           |
|-------------------|------------------------------------------------------|
|    Protección     |        Helmet, express-rate-limit, fail2ban.         |
|-------------------|------------------------------------------------------|
```



## Estructura del proyecto

```
salud_total/
├── backend/
│   ├── server.js                 # Punto de entrada de la API.
│   ├── Dockerfile                # Imagen multi-stage, usuario no-root.
│   ├── package.json
│   └── src/
│       ├── controllers/          # Lógica (auth, citas).
│       ├── db/pool.js            # Conexión a PostgreSQL.
│       ├── logs.js               # Últimas 300 peticiones y errores del servidor (en memoria).
│       ├── middlewares/          # auth (JWT), roles, validate, audit, errores.
│       ├── routes/               # auth, citas, pacientes, medicos, consultas, cobros, inventario, panel, bitacora.
│       └── validators/           # Esquemas Zod de cada módulo.
│
├── frontend/
│   ├── index.html                # Login.
│   ├── pages/                    # dashboard, pacientes, citas, consultas, cobros, inventario, panel y bitacora.
│   ├── css/styles.css
│   └── js/                       # api, auth, layout (menú por rol), dashboard, pacientes, citas, consultas, cobros, inventario, panel y bitacora.
│
├── db/
│   ├── schema.sql                # Tablas, RLS y datos semilla.
│   ├── migrations/               # Cambios posteriores (token_blacklist, cobros).
│   └── dev/                      # Solo local: usuarios de prueba, insumos y medicamentos.
│
├── hardening/
│   ├── jail.local                # Configuración de fail2ban.
│   ├── filter.d/nginx-4xx.conf   # Filtro propio contra fuzzing.
│   └── logs/nginx/               # Logs que lee fail2ban.
│
├── docker-compose.yml            # Producción.
├── docker-compose.override.yml   # Ajustes solo para local.
├── .vscode/settings.json         # Live Server solo recarga con cambios del frontend.
├── nginx.conf
├── .env.example
└── README.md
```

---

## Roles del sistema

```text
|-------------------|--------------------------------------------------------|
|        Rol        |                    Qué puede hacer                     |
|-------------------|--------------------------------------------------------|
|     Director      |       Acceso total, incluidas finanzas y panel.        |
|-------------------|--------------------------------------------------------|
|   Administrador   |     Gestión operativa de una o varias sucursales.      |
|-------------------|--------------------------------------------------------|
|      Médico       |   Solo sus pacientes, consultas, estudios y recetas.   |
|-------------------|--------------------------------------------------------|
|     Recepción     |   Agenda, pacientes y cobros, sin ver diagnósticos.    |
|-------------------|--------------------------------------------------------|
|      Cajero       |                Cobros y corte de caja.                 |
|-------------------|--------------------------------------------------------|
```

Los médicos solo pueden ver sus propias consultas gracias a **Row Level Security** en PostgreSQL.

---

## Arranque en local (desarrollo)

### Requisitos

- [Node.js LTS](https://nodejs.org)

- [Docker Desktop](https://www.docker.com/products/docker-desktop) (con WSL 2 en Windows)

- VS Code + extensión **Live Server**


### 1.- Variables de entorno

```bash
cp .env.example .env
cp backend/.env.example backend/.env
```

En `backend/.env` para local:

```env
DB_HOST=db
CORS_ORIGIN=http://127.0.0.1:5500,http://localhost:5500
```

> Pon contraseñas y `JWT_SECRET` propios.

> Nunca uses los del `.env.example`, como consejo y recomendación.

> Generar un secreto: `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`

La contraseña de `DB_PASSWORD` debe coincidir con la de `db/dev/03_dev_seed.sql` (en local es `salud_total_api_dev`). Lo más fácil: `Copy-Item backend/.env.local.example backend/.env`.






### 2.- Levantar base de datos y API

```bash
docker compose up -d --build db backend
docker compose ps
```

`docker-compose.override.yml` se carga solo y en local:

- Publica la API en `http://127.0.0.1:3000`.   

- Crea el usuario de base de datos de la API.

- Carga los usuarios de prueba.





### 3.- Abrir el frontend

En VS Code: clic derecho en `frontend/index.html` → **Open with Live Server**.





### 4.- Usuarios de prueba

Contraseña de todos: **`SaludTotal2026`**

```text
|------------------------------|-------------------|
|            Correo            |        Rol        |
|------------------------------|-------------------|
|   director@saludtotal.com    |     Director      |
|------------------------------|-------------------|
|     admin@saludtotal.com     |   Administrador   |
|------------------------------|-------------------|
|    medico@saludtotal.com     |      Médico       |
|------------------------------|-------------------|
|   recepcion@saludtotal.com   |     Recepción     |
|------------------------------|-------------------|
|    cajero@saludtotal.com     |      Cajero       |
|------------------------------|-------------------|
```


> En Windows, si PowerShell bloquea `npm`, usa `npm.cmd`.

---

## Despliegue en servidor (producción)

En producción **no** se usa `docker-compose.override.yml` ni `db/dev/`.





### 1.- Variables de entorno

```bash
cp .env.example .env                  # POSTGRES_PASSWORD
cp backend/.env.example backend/.env  # DB_USER, DB_PASSWORD, JWT_SECRET, CORS_ORIGIN
```

`POSTGRES_PASSWORD` (raíz) y `DB_PASSWORD` (backend) son **distintas**: una es del superusuario y otra del usuario limitado de la API.






### 2.- Carpeta de logs para fail2ban

```bash
mkdir -p hardening/logs/nginx
```





### 3.- Levantar todo

```bash
docker compose -f docker-compose.yml up -d --build
```

Orden de arranque: `db` → (cuando está *healthy*) `backend` → `nginx`.







### 4.- Crear el usuario de la API en PostgreSQL

```bash
docker exec -it salud_total_db psql -U postgres -d salud_total -c "CREATE ROLE salud_total_api LOGIN PASSWORD 'LA_MISMA_DE_BACKEND_ENV';"

docker exec -it salud_total_db psql -U postgres -d salud_total -c "GRANT CONNECT ON DATABASE salud_total TO salud_total_api;"

docker exec -it salud_total_db psql -U postgres -d salud_total -c "GRANT USAGE ON SCHEMA public TO salud_total_api;"

docker exec -it salud_total_db psql -U postgres -d salud_total -c "GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO salud_total_api;"

docker exec -it salud_total_db psql -U postgres -d salud_total -c "GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO salud_total_api;"

docker exec -it salud_total_db psql -U postgres -d salud_total -c "REVOKE UPDATE, DELETE ON bitacora_auditoria FROM salud_total_api;"
```

> El `GRANT ... SEQUENCES` es necesario: sin él, la API no puede insertar en tablas con `SERIAL` (por ejemplo la bitácora al hacer login).





### 5.- Crear el primer usuario

```bash
docker exec -it salud_total_api node -e "console.log(require('bcrypt').hashSync('TU_PASSWORD', 12))"
docker exec -it salud_total_db psql -U postgres -d salud_total -c "

INSERT INTO usuarios (nombre, email, password_hash, rol_id, sucursal_id) VALUES ('Director', 'director@saludtotal.com', 'PEGA_EL_HASH', 1, 1);"
```





### 6.- Certificado TLS (Certbot)

Nginx espera el certificado en `certbot/conf/live/sistema.saludtotal.com/`. Genéralo con Certbot antes de levantar Nginx.






### 7.- fail2ban (en el host, fuera de Docker)

```bash
sudo apt install fail2ban

sudo cp hardening/filter.d/nginx-4xx.conf /etc/fail2ban/filter.d/

# Edita hardening/jail.local y pon la ruta real del proyecto en logpath.

sudo cp hardening/jail.local /etc/fail2ban/jail.local

sudo systemctl restart fail2ban

sudo fail2ban-client status
```

---

## API

Base: `/api/v1` — todas las rutas (menos login y salud) requieren `Authorization: Bearer <token>`.

```text
|------------|--------------------------------|----------------------------------------|
|   Método   |              Ruta              |                 Roles                  |
|------------|--------------------------------|----------------------------------------|
|    GET     |             /salud             |                público                 |
|------------|--------------------------------|----------------------------------------|
|    POST    |          /auth/login           |     público (5 intentos / 15 min)      |
|------------|--------------------------------|----------------------------------------|
|    POST    |         /auth/refresh          |              autenticado               |
|------------|--------------------------------|----------------------------------------|
|    POST    |          /auth/logout          |              autenticado               |
|------------|--------------------------------|----------------------------------------|
|    GET     |             /citas             |   todos menos cajero (médico: suyas)   |
|------------|--------------------------------|----------------------------------------|
|    POST    |             /citas             |       recepcion, administrador.        |
|------------|--------------------------------|----------------------------------------|
|    PUT     |           /citas/:id           |       recepcion, administrador.        |
|------------|--------------------------------|----------------------------------------|
|   PATCH    |      /citas/:id/cancelar       |       recepcion, administrador.        |
|------------|--------------------------------|----------------------------------------|
|    POST    |           /pacientes           |        recepcion, administrador        |
|------------|--------------------------------|----------------------------------------|
|    GET     |           /pacientes           |           todos menos cajero           |
|------------|--------------------------------|----------------------------------------|
|    GET     |         /pacientes/:id         |           todos menos cajero           |
|------------|--------------------------------|----------------------------------------|
|    PUT     |         /pacientes/:id         |        recepcion, administrador        |
|------------|--------------------------------|----------------------------------------|
|    GET     |   /pacientes/:id/expediente    |    medico, administrador, director     |
|------------|--------------------------------|----------------------------------------|
|    POST    |           /consultas           |                 medico                 |
|------------|--------------------------------|----------------------------------------|
|    POST    |    /consultas/:id/estudios     |                 medico                 |
|------------|--------------------------------|----------------------------------------|
|    POST    |     /consultas/:id/receta      |                 medico                 |
|------------|--------------------------------|----------------------------------------|
|    GET     |   /consultas/recetas/:id/pdf   |    medico, administrador, director     |
|------------|--------------------------------|----------------------------------------|
|    GET     |            /cobros             |   todos menos medico (cajero: suyos)   |
|------------|--------------------------------|----------------------------------------|
|    POST    |            /cobros             |    cajero, recepcion, administrador    |
|------------|--------------------------------|----------------------------------------|
|    GET     |       /cobros/servicios        |           todos menos medico           |
|------------|--------------------------------|----------------------------------------|
|    GET     |       /cobros/pendientes       |    cajero, recepcion, administrador    |
|------------|--------------------------------|----------------------------------------|
|    GET     |        /cobros/resumen         |    cajero, recepcion, administrador    |
|------------|--------------------------------|----------------------------------------|
|    POST    |         /cobros/corte          |    cajero, recepcion, administrador    |
|------------|--------------------------------|----------------------------------------|
|    GET     |         /cobros/cortes         |           todos menos medico           |
|------------|--------------------------------|----------------------------------------|
```


### Actualizar una base que ya existe (migración de Cobros)

Los `.sql` de Docker solo corren la **primera vez**. Si tu base ya estaba creada, corre la migración una sola vez (no borra nada):

```powershell
docker compose up -d
docker compose exec db sh -c 'PGPASSWORD=$POSTGRES_PASSWORD psql -U postgres -d salud_total -f /docker-entrypoint-initdb.d/04_cobros.sql'
docker compose up -d --build backend
```


- `consultas_por_cobrar()` → el Cajero ve paciente y médico de la consulta, **nunca el diagnóstico** (RLS sigue activo).

- Una consulta solo se puede cobrar **una vez** (índice único → 409).

- El total lo calcula el backend con los precios de `servicios`; los pagos deben sumar exactamente el total.


```text
|----------|-----------------------------------|----------------------------------------|
|   GET    |        /inventario/insumos        |   administrador, recepcion, director   |
|----------|-----------------------------------|----------------------------------------|
|   POST   |        /inventario/insumos        |             administrador              |
|----------|-----------------------------------|----------------------------------------|
|   PUT    |      /inventario/insumos/:id      |             administrador              |
|----------|-----------------------------------|----------------------------------------|
|   GET    |   /inventario/insumos/:id/lotes   |   administrador, recepcion, director   |
|----------|-----------------------------------|----------------------------------------|
|   POST   |      /inventario/movimientos      |        administrador, recepcion        |
|----------|-----------------------------------|----------------------------------------|
|   GET    |      /inventario/movimientos      |   administrador, recepcion, director   |
|----------|-----------------------------------|----------------------------------------|
|   GET    |          /panel/resumen           |        director, administrador         |
|----------|-----------------------------------|----------------------------------------|
|   GET    |     /panel/inventario-critico     |        director, administrador         |
|----------|-----------------------------------|----------------------------------------|
|   GET    |             /bitacora             |        director, administrador         |
|----------|-----------------------------------|----------------------------------------|
|   GET    |         /bitacora/resumen         |        director, administrador         |
|----------|-----------------------------------|----------------------------------------|
|   GET    |        /bitacora/usuarios         |        director, administrador         |
|----------|-----------------------------------|----------------------------------------|
|   GET    |        /bitacora/servidor         |        director, administrador         |
|----------|-----------------------------------|----------------------------------------|
|   GET    |             /medicos              |           todos (con sesión)           |
|----------|-----------------------------------|----------------------------------------|
|   POST   |             /medicos              |             administrador              |
|----------|-----------------------------------|----------------------------------------|
```






## Seguridad

**Red y contenedores**

- DB y API **sin puertos publicados** en producción; solo Nginx expone 80/443.

- Redes separadas: `internal` (db, backend) y `edge` (backend, nginx).

- Contenedores como **usuario no-root**, `cap_drop: ALL` y `no-new-privileges`.

- Backend con filesystem **read-only**: si alguien logra RCE, no puede persistir nada.

- Límites de CPU y memoria por contenedor.




**Aplicación**

- Contraseñas con **bcrypt** (costo 12).

- JWT de 30 minutos, firmado y verificado **solo con HS256**, con **rotación** en cada refresh (un token reusado se rechaza) y **lista negra** al hacer logout.

- En **cada petición** se revisa el usuario en la base: si lo desactivan pierde el acceso al momento, y si le cambian el rol aplica al instante.

- Sesión con tope de **12 horas** (`SESION_MAX_HORAS`), aunque el token se siga renovando.

- Login con **tiempo constante**: tarda lo mismo exista o no el correo (evita enumerar usuarios).

- Validación de todo lo que entra con **Zod**.

- Rate limit global (300 req / 15 min) y de login (5 / 15 min).

- Headers de seguridad con **Helmet** (CSP, HSTS).

- Enlaces de estudios **solo http(s)** (bloquea `javascript:`) y comodines `%` `_` escapados en el buscador.

- Dependencias sin vulnerabilidades conocidas (`npm audit`: 0).

- **Bitácora de auditoría** de logins, logins fallidos y acciones; la API no puede editarla ni borrarla.

- **Logs del servidor** (pantalla Bitácora → Servidor): sin contraseñas, tokens, cuerpos ni query strings.

- **Row Level Security**: cada médico solo ve sus consultas.




**Perímetro**

- TLS 1.2 / 1.3 con cifrados fuertes.

- Rate limit en Nginx (login más estricto que el resto).

- **CSP estricta** en el frontend: solo scripts y estilos propios, sin código en línea, sin plugins ni iframes, y `connect-src 'self'` (aunque se colara un XSS, no podría mandar el token a otro servidor).

- Bloqueo de archivos ocultos (`.env`, `.git`).

- **fail2ban** contra rate-limit, escaneo de rutas y fuzzing.

---




## Bitácora y logs

El sistema guarda **dos tipos de registro**, y los dos se ven en el menú **Bitácora**, solo para el director y el administrador.

```text
|---------------------|---------------------------------------|----------------------------------------------|
|                     |         BITÁCORA DE AUDITORÍA         |              LOGS DEL SERVIDOR               |
|---------------------|---------------------------------------|----------------------------------------------|
|     Qué guarda      |       Quién hizo qué y cuándo.        |    Cada petición a la API y sus errores.     |
|---------------------|---------------------------------------|----------------------------------------------|
|     Dónde vive      |    En la tabla bitacora_auditoria.    |      En la memoria de la API (logs.js).      |
|---------------------|---------------------------------------|----------------------------------------------|
|     Cuánto dura     |             Para siempre.             |   Las últimas 300; se borran al reiniciar.   |
|---------------------|---------------------------------------|----------------------------------------------|
|   Se puede borrar   |   No, tiene REVOKE UPDATE y DELETE.   |           Sí, al reiniciar la API.           |
|---------------------|---------------------------------------|----------------------------------------------|
|       Pestaña       |              Auditoría.               |                  Servidor.                   |
|---------------------|---------------------------------------|----------------------------------------------|
|     Quién la ve     |       Director y administrador.       |          Director y administrador.           |
|---------------------|---------------------------------------|----------------------------------------------|
```

### 1.- Bitácora de auditoría

Cada vez que alguien entra, sale o cambia algo, se guarda **una fila** en `bitacora_auditoria`.

```text
Usuario hace algo
   |
   |-- Login / Logout   ->  authController.js   ->  registrarAuditoria()
   |
   `-- POST/PUT/DELETE  ->  ruta con auditar('tabla')
                              |
                              `-- res.on('finish'): solo si respondió 2xx  ->  INSERT en bitacora_auditoria
```

```text
|-------------------|-----------------------------------------------------------------------------|--------------------------|
|      ACCIÓN       |                              CUÁNDO SE GUARDA                               |     QUIÉN LA ESCRIBE     |
|-------------------|-----------------------------------------------------------------------------|--------------------------|
|       LOGIN       |                 Entra con su correo y contraseña correctos.                 |    authController.js     |
|-------------------|-----------------------------------------------------------------------------|--------------------------|
|   LOGIN_FALLIDO   |   El correo no existe, la contraseña está mal o el usuario está inactivo.   |    authController.js     |
|-------------------|-----------------------------------------------------------------------------|--------------------------|
|      LOGOUT       |                            Le da clic en Salir.                             |    authController.js     |
|-------------------|-----------------------------------------------------------------------------|--------------------------|
|      INSERT       |                         Un POST que respondió 2xx.                          |   middlewares/audit.js   |
|-------------------|-----------------------------------------------------------------------------|--------------------------|
|      UPDATE       |                      Un PUT o PATCH que respondió 2xx.                      |   middlewares/audit.js   |
|-------------------|-----------------------------------------------------------------------------|--------------------------|
|      DELETE       |                        Un DELETE que respondió 2xx.                         |   middlewares/audit.js   |
|-------------------|-----------------------------------------------------------------------------|--------------------------|
```

Esto es lo que trae cada fila.

```text
|--------------------|-------------------------------------------------------------|
|       CAMPO        |                           QUÉ ES                            |
|--------------------|-------------------------------------------------------------|
|       fecha        |        La hora exacta, en zona America/Mexico_City.         |
|--------------------|-------------------------------------------------------------|
|     usuario_id     |       Quién fue; queda vacío si el correo no existe.        |
|--------------------|-------------------------------------------------------------|
|       accion       |   LOGIN, LOGIN_FALLIDO, LOGOUT, INSERT, UPDATE o DELETE.    |
|--------------------|-------------------------------------------------------------|
|   tabla_afectada   |    Pacientes, citas, consultas, cobros, inventario, etc.    |
|--------------------|-------------------------------------------------------------|
|    registro_id     |          El número del registro, por ejemplo #34.           |
|--------------------|-------------------------------------------------------------|
|      detalle       |   Solo en los fallidos: el correo que usaron y el motivo.   |
|--------------------|-------------------------------------------------------------|
|     ip_origen      |                    Desde dónde se hizo.                     |
|--------------------|-------------------------------------------------------------|
```

> La API tiene `REVOKE UPDATE, DELETE` sobre esta tabla: **aunque alguien hackee la API, no puede borrar sus huellas**.

> Si hay muchos **LOGIN_FALLIDO** seguidos desde la misma IP, alguien está adivinando contraseñas por fuerza bruta.

### 2.- Logs del servidor

Todas las peticiones pasan por `registrarPeticiones` (en `logs.js`) **antes** del rate limit, así también se ven los **429**.

```text
Petición  ->  registrarPeticiones  ->  rate limit  ->  ruta  ->  respuesta
                     |                                              |
                     `------------  se guarda al terminar  <--------'

Si truena algo  ->  middlewares/errores.js  ->  registrarError()  ->  tabla Errores
```

Se guardan en **memoria**, solo las últimas 300 y con las más nuevas arriba. Al reiniciar la API, empiezan en cero.

```text
|-------------------|---------------------------------------------------------|
|       CAMPO       |                         QUÉ ES                          |
|-------------------|---------------------------------------------------------|
|       fecha       |                 La hora de la petición.                 |
|-------------------|---------------------------------------------------------|
|   metodo / ruta   |   Por ejemplo GET /api/v1/citas, sin los ?parámetros.   |
|-------------------|---------------------------------------------------------|
|      estado       |       200 = bien, 4xx = rechazada y 5xx = error.        |
|-------------------|---------------------------------------------------------|
|        ms         |       Lo que tardó; más de 1 s cuenta como lenta.       |
|-------------------|---------------------------------------------------------|
|   usuario / rol   |             Quién la hizo, si tenía sesión.             |
|-------------------|---------------------------------------------------------|
|        ip         |                  Desde dónde se hizo.                   |
|-------------------|---------------------------------------------------------|
```

### 3.- Lo que nunca se guarda

```text
|-------------------------------|-----------------------------------------------------|
|        NUNCA SE GUARDA        |                       POR QUÉ                       |
|-------------------------------|-----------------------------------------------------|
|         Contraseñas.          |   Ni en los fallidos; solo el correo y el motivo.   |
|-------------------------------|-----------------------------------------------------|
|          Tokens JWT.          |    Con un token robado se entra sin contraseña.     |
|-------------------------------|-----------------------------------------------------|
|   El cuerpo de la petición.   |        Trae los datos médicos del paciente.         |
|-------------------------------|-----------------------------------------------------|
|   El query string (?q=...).   |          Puede traer nombres o búsquedas.           |
|-------------------------------|-----------------------------------------------------|
|         /api/v1/salud         |    Docker la llama cada rato y solo hace ruido.     |
|-------------------------------|-----------------------------------------------------|
```

### 4.- Consultarla por API

```text
GET /api/v1/bitacora?accion=LOGIN_FALLIDO&desde=2026-12-01&hasta=2026-12-04&pagina=1&limite=50
GET /api/v1/bitacora/resumen      ->  movimientos, logins, fallidos y usuarios de hoy
GET /api/v1/bitacora/usuarios     ->  lista para el filtro
GET /api/v1/bitacora/servidor     ->  peticiones y errores en memoria
```

---




## Comandos útiles

```bash
docker compose ps                     # Estado de los containers.
docker compose logs -f backend        # Logs en vivo de la API.

docker compose restart backend        # Restart de la API.

docker compose up -d --build backend  # Rebuilding tras cambiar el code.

docker compose down                   # Apagar pero conservando los datos.

docker compose down -v                # Apagar y borrar la base de datos.



# Entrar a la base de datos
docker exec -it salud_total_db psql -U postgres -d salud_total

```

---

## Problemas comunes


```text
|----------------------------------------------------|------------------------------------------------------------------------------------------------|
|                      Síntoma                       |                                            Solución                                            |
|----------------------------------------------------|------------------------------------------------------------------------------------------------|
|        No se pudo conectar con el servidor         |   Revisa que la API esté arriba: docker compose ps y abre http://127.0.0.1:3000/api/v1/salud   |
|----------------------------------------------------|------------------------------------------------------------------------------------------------|
|           Error de CORS en el navegador            |           Agrega el origen exacto de Live Server a CORS_ORIGIN y reinicia el backend           |
|----------------------------------------------------|------------------------------------------------------------------------------------------------|
|                Demasiados intentos                 |           Límite de login alcanzado; espera 15 min o docker compose restart backend            |
|----------------------------------------------------|------------------------------------------------------------------------------------------------|
|   Credenciales inválidas con usuarios de prueba    |            La DB se creó antes del seed: docker compose down -v y vuelve a levantar            |
|----------------------------------------------------|------------------------------------------------------------------------------------------------|
|           permission denied for sequence           |                    Falta el GRANT ... ON ALL SEQUENCES al usuario de la API                    |
|----------------------------------------------------|------------------------------------------------------------------------------------------------|
|   npm.ps1 ... ejecución de scripts deshabilitada   |               Usa npm.cmd o Set-ExecutionPolicy -Scope CurrentUser RemoteSigned                |
|----------------------------------------------------|------------------------------------------------------------------------------------------------|
|          Cambié schema.sql y no se aplica          |           Los scripts de init solo corren con volumen nuevo: docker compose down -v            |
|----------------------------------------------------|------------------------------------------------------------------------------------------------|
```

---

<p align="center"><b>Salud Total</b> · Proyecto académico · Universidad Amerike</p>
