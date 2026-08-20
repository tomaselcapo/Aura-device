# Guía de despliegue — Aura Device con pagos reales

Esta guía te lleva paso a paso desde cero hasta tener el sitio funcionando en internet, con pagos
reales por tarjeta a través de Mercado Pago. No hace falta que sepas programar, pero sí vas a tener
que crear algunas cuentas y copiar/pegar algunos valores con cuidado.

Tiempo estimado: 45–60 minutos la primera vez.

---

## Antes de empezar

Vas a crear 3 cuentas gratuitas:
1. **Mercado Pago Developers** (para cobrar)
2. **Supabase** (para la base de datos)
3. **GitHub** y **Render** (para alojar el sitio y el servidor)

Ningún paso tiene costo. Lo único que vas a pagar de acá en adelante es la comisión normal de
Mercado Pago por cada venta (no hay cuota mensual de plataforma).

---

## Paso 1 — Credenciales de Mercado Pago

1. Entrá a https://www.mercadopago.com.ar/developers/panel
2. Iniciá sesión con la cuenta de Mercado Pago del negocio (o creá una si no tenés).
3. Creá una aplicación nueva (cualquier nombre, por ejemplo "Aura Device Web").
4. Andá a **Tus integraciones > (tu app) > Credenciales de producción**.
5. Copiá el **Access Token de producción** (empieza con `APP_USR-...`). Guardalo en un lugar seguro,
   lo vas a necesitar en el Paso 4.

> ⚠️ Mientras estés probando, podés usar las **credenciales de prueba** en su lugar, y pagar con las
> tarjetas de prueba que te da Mercado Pago, para no cobrar plata real hasta estar seguro de que
> todo funciona.

---

## Paso 2 — Base de datos (Supabase, gratis)

1. Entrá a https://supabase.com y creá una cuenta gratuita.
2. Creá un **New Project**. Elegí una contraseña de base de datos y guardala.
3. Una vez creado, andá a **SQL Editor > New query**.
4. Abrí el archivo `schema.sql` que te entregué, copiá todo su contenido, pegalo ahí y apretá **Run**.
   Esto crea las tablas de productos, pedidos y configuración, y carga tu stock actual.
5. Andá a **Project Settings > Database > Connection string**, elegí el modo **URI**, y copiá el
   texto completo (empieza con `postgresql://postgres:...`). Reemplazá `[YOUR-PASSWORD]` por la
   contraseña que elegiste. Este es tu `DATABASE_URL`.

---

## Paso 3 — Subir el código a GitHub

1. Entrá a https://github.com y creá una cuenta gratuita si no tenés.
2. Creá un repositorio nuevo (botón verde "New"). Ponele de nombre `aura-device`. Dejalo privado si
   querés.
3. En la página del repositorio recién creado, usá la opción **"uploading an existing file"** (subir
   archivos existentes) — no hace falta usar la terminal ni instalar nada.
4. Arrastrá ahí TODOS los archivos que te entregué: `server.js`, `package.json`, `schema.sql`,
   `.env.example`, y la carpeta `public` completa (con `index.html` adentro).
5. Confirmá los cambios ("Commit changes").

---

## Paso 4 — Desplegar en Render (gratis)

1. Entrá a https://render.com y creá una cuenta (podés entrar directo con GitHub).
2. Click en **New > Web Service**.
3. Conectá tu cuenta de GitHub y elegí el repositorio `aura-device`.
4. Configurá:
   - **Name**: `aura-device` (o el que quieras — va a formar parte de tu URL)
   - **Region**: la más cercana a Argentina disponible
   - **Build Command**: `npm install`
   - **Start Command**: `npm start`
   - **Instance Type**: Free
5. Bajá hasta **Environment Variables** y agregá una por una:
   - `MP_ACCESS_TOKEN` → el token que copiaste en el Paso 1
   - `DATABASE_URL` → la cadena de conexión del Paso 2
   - `ADMIN_TOKEN` → inventá una clave larga y difícil de adivinar (por ejemplo, generá una en
     https://1password.com/password-generator). Guardala, la vas a necesitar en el panel admin del
     sitio.
   - `SITE_URL` → por ahora dejala vacía, la completamos después de que Render te dé la URL final.
6. Click en **Create Web Service**. Esperá unos minutos mientras se instala y despliega.
7. Cuando termine, Render te va a mostrar una URL pública, algo como
   `https://aura-device.onrender.com`. Copiala.
8. Volvé a **Environment > Environment Variables**, editá `SITE_URL` y pegá esa misma URL. Guardá —
   esto va a reiniciar el servicio automáticamente.

> Nota sobre el plan gratuito de Render: el servidor "se duerme" después de un rato sin uso y tarda
> unos segundos en despertar con la primera visita del día. Para un negocio chico está bien para
> empezar; si más adelante querés que esté siempre activo al instante, podés pasar a un plan pago
> económico (~US$7/mes).

---

## Paso 5 — Probar que todo funciona

1. Abrí `https://tu-servicio.onrender.com` en el navegador — debería verse tu sitio de Aura Device,
   ahora con los productos viniendo de la base de datos real.
2. Abrí el panel admin (⚙️) → pestaña **Configuración**. Vas a ver un punto verde que dice
   "Conectado al servidor real".
3. Pegá tu `ADMIN_TOKEN` (el que inventaste en el Paso 4) en el campo "Token de administrador" y
   guardá. Ahora podés agregar/editar/borrar equipos y esos cambios quedan guardados de verdad.
4. Entrá a la ficha de un equipo. Deberías ver el botón **"💳 Pagar con tarjeta"**. Al tocarlo te
   lleva a la pantalla de pago de Mercado Pago.
5. Si estás usando credenciales de **prueba**, pagá con una tarjeta de prueba
   (https://www.mercadopago.com.ar/developers/es/docs/checkout-pro/additional-content/your-integrations/test/cards)
   para confirmar que el flujo completo funciona, incluyendo que el equipo pase a "VENDIDO"
   automáticamente después del pago aprobado.
6. Cuando estés conforme, volvé a Mercado Pago Developers y reemplazá el `MP_ACCESS_TOKEN` en Render
   por el de **producción** para empezar a cobrar de verdad.

---

## Paso 6 — Conectar tu dominio propio (opcional)

1. En Render, andá a tu servicio > **Settings > Custom Domain**.
2. Seguí las instrucciones para agregar tu dominio (por ejemplo `www.auradevice.com.ar`) — vas a
   tener que crear un registro CNAME en el panel de tu proveedor de dominio.
3. Una vez conectado, actualizá también la variable `SITE_URL` en Render para que sea tu dominio
   propio en vez de la URL de onrender.com.

---

## Qué se guarda dónde a partir de ahora

- **Productos, pedidos y cotización del dólar**: en la base de datos de Supabase (permanente, real).
- **Plan Canje y opiniones de clientes**: por ahora siguen guardándose en el almacenamiento de
  prueba de Claude, que solo funciona dentro de la vista previa del artifact — **no van a
  guardarse en tu sitio ya publicado**. Si querés que también queden guardadas de verdad ahí, es
  un paso siguiente que podemos hacer (agregar esas tablas a la base de datos, igual que hicimos
  con productos).

## Si algo falla

- **El sitio no carga productos**: revisá que `DATABASE_URL` esté bien copiado en Render y que hayas
  corrido el `schema.sql` en Supabase.
- **El botón "Pagar con tarjeta" no aparece**: significa que el sitio no detectó el backend. Revisá
  en el panel admin que diga "Conectado al servidor real". Si no, revisá los logs del servicio en
  Render (pestaña "Logs").
- **El pago no marca el equipo como vendido**: revisá que `SITE_URL` en Render sea exactamente la
  URL pública real (Mercado Pago necesita esa URL para poder avisarte del pago vía webhook).
