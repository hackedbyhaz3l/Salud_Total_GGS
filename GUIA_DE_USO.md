# Salud Total — Guía de uso

Paso a paso para usar el sistema: **registrar un paciente, agendar su cita, atenderla y cobrarla.**

El orden siempre es el mismo:

> **Recepción** registra y agenda → **Médico** atiende → **Cajero** cobra.

---

## Índice

1. [Prender el sistema](#1--prender-el-sistema)

2. [Usuarios de prueba](#2--usuarios-de-prueba)

3. [Registrar un paciente](#3--registrar-un-paciente-recepción)

4. [Agendar una cita](#4--agendar-una-cita-recepción)

5. [Atender la consulta](#5--atender-la-consulta-médico)

6. [Cobrar](#6--cobrar-cajero)

7. [Corte de caja](#7--corte-de-caja-cajero)

8. [Bitácora y logs](#8--bitácora-y-logs-director--admin)

9. [Apagar el sistema](#9--apagar-el-sistema)

10. [Problemas comunes](#10--problemas-comunes)

---

## 1.- Prender el sistema

1.- Abre **Docker Desktop** y espera a que la ballena esté quieta.

2.- En **PowerShell**:

```powershell
cd "C:\Users\Diego Soto Vargas\Documents\HDD_v1\Salud_Total\salud_total"
docker compose up -d
docker compose ps
```

3.- `db` y `backend` deben decir **healthy**.

4.- En **VS Code**: `frontend` → clic derecho en `index.html` → **Open with Live Server**.

5.- En el navegador presiona **Ctrl+F5** para cargar la versión más nueva.

---

## 2.- Usuarios de prueba

Contraseña de todos: **`SaludTotal2026`**

```text
|------------------------------|-------------------|-----------------------------------------|
|            Correo            |        Rol        |            Para qué lo usas             |
|------------------------------|-------------------|-----------------------------------------|
|   recepcion@saludtotal.com   |     Recepción     |   Registrar pacientes y agendar citas   |
|------------------------------|-------------------|-----------------------------------------|
|    medico@saludtotal.com     |      Médico       |   Atender citas, receta y expediente    |
|------------------------------|-------------------|-----------------------------------------|
|    cajero@saludtotal.com     |      Cajero       |     Cobrar y hacer el corte de caja     |
|------------------------------|-------------------|-----------------------------------------|
|     admin@saludtotal.com     |   Administrador   |     Todo lo operativo + inventario      |
|------------------------------|-------------------|-----------------------------------------|
|   director@saludtotal.com    |     Director      |   Ver todo y el panel (solo consulta)   |
|------------------------------|-------------------|-----------------------------------------|
```

> El login solo deja **5 intentos cada 15 minutos**. Si te bloquea: `docker compose restart backend`.

---

## 3.- Registrar un paciente (Recepción)

> Un paciente **tiene que estar registrado** antes de poder agendarle una cita.

1.- Entra con `recepcion@saludtotal.com`.

2.- En el **Inicio**, dale **+ Nuevo paciente** (se abre el formulario solo).

3.- Llena los datos. Solo el **nombre** es obligatorio:

```text
|-------------------------|--------------------------------|
|          Campo          |            Ejemplo             |
|-------------------------|--------------------------------|
|     Nombre completo     |   María Fernanda Ruiz Torres   |
|-------------------------|--------------------------------|
|   Fecha de nacimiento   |           23/08/1992           |
|-------------------------|--------------------------------|
|          Sexo           |               F                |
|-------------------------|--------------------------------|
|        Teléfono         |           5534567890           |
|-------------------------|--------------------------------|
|         Correo          |     maria.ruiz@correo.com      |
|-------------------------|--------------------------------|
```

4.- **Guardar**.

> El sistema no revisa duplicados: antes de registrar, **búscalo** para ver si ya existe.

---

## 4.- Agendar una cita (Recepción)

1.- Arriba dale **Inicio** → **+ Nueva cita**.

2.- **Paciente:** escribe las primeras letras (`mar`) y **elígelo de la lista** que sale sola.

3.- Llena el resto:

```text
|-----------------|-------------------------------------------|
|      Campo      |                  Ejemplo                  |
|-----------------|-------------------------------------------|
|     Médico      |              Dra. Ana López               |
|-----------------|-------------------------------------------|
|    Sucursal     |                  Centro                   |
|-----------------|-------------------------------------------|
|      Fecha      |                    Hoy                    |
|-----------------|-------------------------------------------|
|   Hora inicio   |   10:00 (la de fin se pone sola: 10:30)   |
|-----------------|-------------------------------------------|
```

4.- **Agendar**. Debe salir el aviso **"Cita agendada"**.

5.- Regresa a **Inicio**: la cita aparece en **Agenda de hoy**.

> Si sale **"El registro ya existe o el horario está ocupado"**, esa doctora ya tiene cita a esa hora: cambia la hora.

---

## 5.- Atender la consulta (Médico)

1.- **Salir** y entra con `medico@saludtotal.com`.

2.- En el **Inicio**, dale **Atender citas**.

3.- En la cita, dale **Atender**. El formulario se abre **arriba de la página**.

4.- Llena la consulta. Ejemplo:

```text
|----------------------|-------------------------------------------|
|        Campo         |                  Ejemplo                  |
|----------------------|-------------------------------------------|
|      Peso (kg)       |                    68                     |
|----------------------|-------------------------------------------|
|      Talla (cm)      |                    170                    |
|----------------------|-------------------------------------------|
|   Presión arterial   |                  120/80                   |
|----------------------|-------------------------------------------|
|        Motivo        |   Dolor de garganta y fiebre de 2 días    |
|----------------------|-------------------------------------------|
|     Diagnóstico      |         Faringoamigdalitis aguda          |
|----------------------|-------------------------------------------|
|     Tratamiento      |   Antibiótico 7 días, líquidos y reposo   |
|----------------------|-------------------------------------------|
|        Notas         |      Regresar en 7 días si no mejora      |
|----------------------|-------------------------------------------|
```

5.- **Receta** (cada medicamento en su renglón, con **Enter**):

```text
1. Amoxicilina 500 mg — 1 cápsula cada 8 horas por 7 días.
2. Paracetamol 500 mg — 1 tableta cada 6 horas si hay fiebre.
3. Abundantes líquidos y reposo por 3 días.
```

6.- **Guardar consulta**. La cita cambia a **atendida**.

7.- Abajo, en **Expediente**, sale la consulta con el botón **Descargar PDF** de la receta.

> Cada médico **solo ve sus propias citas y consultas** (Row Level Security).

---

## 6.- Cobrar (Cajero)

1.- **Salir** y entra con `cajero@saludtotal.com`.

2.- En el **Inicio** ves **Por cobrar hoy**. Dale **Cobrar**.

3.- En la tabla **Por cobrar**, dale **Cobrar** en la consulta del paciente.

4.- Ya viene **Consulta general · $600**. Si hace falta, agrega más con **+ Servicio**.

5.- En **Formas de pago** viene **Efectivo** con el total:

- Si paga combinado: **+ Forma de pago** y reparte el total.

- **Falta por pagar** tiene que quedar en **$0.00**.

6.- Si es efectivo, escribe lo que te dio en **Efectivo recibido** y te calcula el **cambio**.

7.- **Cobrar**. Sale **"Cobro registrado"** y aparece en **Cobros del día**.

> La consulta solo aparece en **Por cobrar** después de que el médico la guardó.

---

## 7.- Corte de caja (Cajero)

1.- En **Cobros**, baja a **Corte de caja**.

2.- Elige el **turno** y escribe el **efectivo que contaste**.

3.- **Cerrar corte**.

4.- En **Cortes del día** sale la diferencia: en **rojo** = falta dinero.

---

## 8.- Bitácora y logs (Director / Admin)

1.- Entra con **director@saludtotal.com** o **admin@saludtotal.com** → menú **Bitácora**.

2.- Pestaña **Auditoría**: quién hizo qué y cuándo.

```text
|-------------------|---------------------------------------------------------|
|      ACCIÓN       |                      QUÉ SIGNIFICA                      |
|-------------------|---------------------------------------------------------|
|       LOGIN       |                Alguien entró al sistema.                |
|-------------------|---------------------------------------------------------|
|   LOGIN FALLIDO   |   El correo o la contraseña están mal; sale en rojo.    |
|-------------------|---------------------------------------------------------|
|      LOGOUT       |                  Alguien cerró sesión.                  |
|-------------------|---------------------------------------------------------|
|       CREAR       |   Se registró algo: un paciente, una cita o un cobro.   |
|-------------------|---------------------------------------------------------|
|     MODIFICAR     |                  Se editó un registro.                  |
|-------------------|---------------------------------------------------------|
|      BORRAR       |                 Se eliminó un registro.                 |
|-------------------|---------------------------------------------------------|
```

3.- Usa los filtros **Usuario**, **Acción**, **Módulo**, **Desde** y **Hasta**, y con **Limpiar** los quitas.

4.- Pestaña **Servidor**: las últimas 300 peticiones a la API, con su estado y su tiempo, y también los errores.

5.- **¿Cómo funciona?**

```text
Auditoría  ->  Se guarda en la base de datos y NUNCA se borra, ni siquiera desde la API.
Servidor   ->  Se guarda en memoria, solo las últimas 300, y se borra al reiniciar la API.
```

> No se guardan contraseñas, tokens ni los datos del paciente. La explicación completa está en el **README**, en **Bitácora y logs**.

> Si ves muchos **LOGIN FALLIDO** seguidos de la misma IP, alguien está adivinando contraseñas.

> Los logs del servidor se borran al reiniciar la API, pero la bitácora de auditoría **nunca** se borra.

---

## 9.- Apagar el sistema

1.- **Live Server:** clic en **Port: 5500** (abajo a la derecha en VS Code).

2.- En **PowerShell**:

```powershell
docker compose down
```

3.- **Docker Desktop:** clic derecho a la ballena → **Quit Docker Desktop**.

> **Nunca** uses `docker compose down -v`: eso **borra la base de datos** completa.

---

## 10.- Problemas comunes

```text
|-----------------------------------------|----------------------------------------------------|
|                Qué pasa                 |                  Cómo se arregla                   |
|-----------------------------------------|----------------------------------------------------|
|   No se pudo conectar con el servidor   |     Prende Docker y corre docker compose up -d     |
|-----------------------------------------|----------------------------------------------------|
|       Error interno del servidor        |       docker compose logs backend --tail 15        |
|-----------------------------------------|----------------------------------------------------|
|           Demasiados intentos           |   Espera 15 min o docker compose restart backend   |
|-----------------------------------------|----------------------------------------------------|
|     No sale el paciente al agendar      |          Primero regístralo en Pacientes           |
|-----------------------------------------|----------------------------------------------------|
|         El médico no ve la cita         |     Revisa la fecha y que sea de la Dra. López     |
|-----------------------------------------|----------------------------------------------------|
|          No sale en Por cobrar          |      El médico tiene que guardar la consulta       |
|-----------------------------------------|----------------------------------------------------|
|     no configuration file provided      |    Entra primero a la carpeta del proyecto (cd)    |
|-----------------------------------------|----------------------------------------------------|
```

---

<p align="center"><b>Salud Total</b> · Guía de uso · Universidad Amerike</p>
