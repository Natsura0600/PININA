# Tutorial: poner Pinina en línea (≈ 20 minutos)

Vas a necesitar: una cuenta de **Vercel** (gratis alcanza para empezar), una de **GitHub** (opcional) y, para WhatsApp, una cuenta de **Meta Business**.

---

## 1. Desplegar la web y el panel

### Opción A · Con la terminal (la más rápida)

1. Descomprimí `pinina-proyecto.zip` y abrí una terminal dentro de la carpeta.
2. Instalá y logueá la CLI de Vercel:
   ```bash
   npm i -g vercel
   vercel login
   ```
3. Desplegá (aceptá las opciones por defecto; nombre sugerido: `pinina`):
   ```bash
   vercel
   ```

### Opción B · Con GitHub
1. Creá un repo **privado** y subí la carpeta (`git init`, `git add .`, `git commit`, `git push`).
2. En vercel.com → **Add New → Project** → elegí el repo → **Deploy**.

> La primera vez va a mostrar un error de base de datos: es normal, falta el paso 2.

---

## 2. Conectar la base de datos (Postgres)

1. Vercel → tu proyecto **pinina** → pestaña **Storage** → **Create Database** → **Neon** (Postgres) → plan gratis → **Connect to Project**.
2. Esto agrega solo la variable `DATABASE_URL`. No hay que crear tablas: se crean solas, con la carta de Pinina cargada.

## 3. Variables de entorno

Proyecto → **Settings → Environment Variables** (marcá Production, Preview y Development):

| Variable | Valor |
|---|---|
| `PANEL_KEY` | La clave del panel. **Elegí una larga** (ej. 4 palabras sueltas). Sin ella el panel no deja entrar. |
| `PININA_ALIAS` | El alias de transferencia que ve el cliente (ej. `pinina.lujan`) |
| `NEXT_PUBLIC_WHATSAPP_NUMBER` | (opcional) Número del local con código de país, solo dígitos: `5491123456789` |

### ⚠️ Créditos del AI Gateway (obligatorio para que el agente conteste)
El agente usa el **AI Gateway de Vercel** y se autentica solo en Vercel (no hace falta clave). Pero en el plan gratis Vercel **bloquea los modelos de Claude** hasta que cargues créditos: el chat responde "Ahora no puedo atenderte por acá" y en los logs aparece *"Free tier users do not have access to this model"*.
1. Entrá a vercel.com → tu equipo → **AI Gateway** → **Top up** y cargá **US$5** (el mínimo).
2. El modelo por defecto es **Claude Haiku 5.5** (US$0,10 por millón de tokens de entrada, US$0,50 de salida): una conversación entera de pedido cuesta menos de un centavo de dólar, así que US$5 alcanzan para miles de pedidos.
3. Para usar otro modelo, creá la variable `AGENT_MODEL` (ej. `anthropic/claude-sonnet-5.5`) y redesplegá.

## 4. Desplegar a producción

Después de la base y las variables hay que volver a desplegar:
```bash
vercel --prod
```
(o en el dashboard: Deployments → los tres puntitos del último → **Redeploy**).

## 5. Hacer público el sitio ⚠️

Por defecto Vercel protege los despliegues con login y **tus clientes no podrían entrar**.
Proyecto → **Settings → Deployment Protection** → desactivá **Vercel Authentication** para *Production* → Save.

## 6. Probar que anda

1. Abrí `https://pinina.vercel.app` (o la URL que te dio Vercel).
2. Entrá a `/panel` con tu `PANEL_KEY`.
3. En el panel tocá **Local: automático** hasta que diga **abierto (manual)** (los lunes y fuera de horario el local figura cerrado y no deja pedir).
4. Hacé un pedido de prueba desde la web y mirá que aparezca en **Pagos** o **En cocina** con sonido.
5. Probá el chat (botón 💬): "una Oklahoma doble para retirar, soy Ana, efectivo".
6. Cuando termines, volvé el local a **automático** y cancelá los pedidos de prueba.

---

## 7. Conectar WhatsApp (el agente atendiendo)

1. Entrá a **developers.facebook.com** → *Create App* → tipo **Business** → agregá el producto **WhatsApp**.
2. En *WhatsApp → API Setup* agregá el número de Pinina (no puede estar usándose en la app común de WhatsApp: hay que migrarlo o usar uno nuevo). Anotá el **Phone number ID**.
3. Creá un **token permanente**: *Business Settings → Users → System Users* → nuevo usuario administrador → *Generate token* con los permisos `whatsapp_business_messaging` y `whatsapp_business_management`.
4. Anotá el **App Secret** (*App settings → Basic*).
5. En Vercel agregá estas variables y redesplegá:

   | Variable | Qué es |
   |---|---|
   | `WHATSAPP_TOKEN` | El token permanente del paso 3 |
   | `WHATSAPP_PHONE_ID` | El Phone number ID |
   | `WHATSAPP_APP_SECRET` | El App Secret |
   | `WHATSAPP_VERIFY_TOKEN` | Una palabra inventada por vos (ej. `pinina-verifica-2026`) |

6. En Meta: *WhatsApp → Configuration → Webhook* → **Edit**:
   - Callback URL: `https://TU-DOMINIO/api/whatsapp`
   - Verify token: el mismo `WHATSAPP_VERIFY_TOKEN`
   - **Verify and save**, y suscribite al campo **messages**.
7. Escribile al número desde otro celular: el agente tiene que contestar. Los pedidos caen al panel y el cliente recibe avisos cuando pasa a la plancha, está listo o sale en camino.

> Meta cobra por conversación iniciada por el negocio; las que inicia el cliente tienen ventana de 24 hs gratuita. Revisá la tarifa vigente en tu cuenta.

---

## 8. Cómo se usa en el día a día

**Cocina (`/panel`)**
- Dejá la pestaña abierta en una tablet y tocá **🔇 Sonido** una vez para activar la campanita.
- Un pedido por transferencia entra en **Pagos**. Cuando verificás el comprobante en el banco, tocá **Pago OK → cocina**. Si el cliente mandó foto por WhatsApp aparece "⚠️ Comprobante recibido".
- Los pedidos en efectivo y de mostrador entran directo a **En cocina**.
- Cocina toca **Listo para retirar** o **Salió el delivery**, y al final **Entregado**.
- Naranja = más de 20 min, rojo = más de 30.
- **Solo cocina** muestra únicamente esa columna, en grande.

**Venta de mostrador:** botón amarillo, elegís productos, medio de pago y "Cobrado → mandar a cocina".

**Se quedaron sin algo:** `/panel/menu` → **Agotada**. La web y el agente dejan de ofrecerlo al instante. Ahí mismo cambiás precios.

**Cerrar antes / abrir fuera de horario:** botón **Local** (automático → cerrado → abierto).

**Bot:** **🤖 Bot prendido/apagado** (si lo apagás, el cliente recibe "en un ratito te responde alguien del local" y respondés vos).

**Caja (`/panel/caja`):** ventas del día, ticket promedio, medios de pago, canales y lo más vendido. También 7 y 30 días.

---

## 9. Ajustes que conviene hacer ya

- **Zonas y costos de envío:** `lib/config.ts` (hoy: $1.500 centro, $2.500 cercanas, $4.000 lejanas; son de ejemplo). Poné los barrios reales en el nombre de cada zona: el agente los usa para ubicar al cliente.
- **Bebidas y otros productos:** cargalos en `lib/seed.ts` **antes del primer arranque**. Si la base ya se creó, avisame y los agrego con una migración.
- **Tono del agente:** función `instrucciones()` en `lib/agent.ts`.
- **Dominio propio:** Vercel → Settings → Domains.

## 10. Si algo falla

| Síntoma | Causa probable |
|---|---|
| Pantalla de error "Falta DATABASE_URL" | Falta el paso 2 o redesplegar después de conectar la base |
| Los clientes ven un login de Vercel | Falta el paso 5 |
| No puedo entrar al panel | `PANEL_KEY` no está cargada en Production, o no redesplegaste |
| "Ahora estamos cerrados" fuera del horario | Es lo esperado; para probar poné el local en abierto (manual) |
| El chat dice "Ahora no puedo atenderte por acá" | Faltan créditos en el AI Gateway (paso 3) o mirá *Logs* del despliegue |
| WhatsApp no responde | Verificá que el webhook esté suscripto a `messages` y que `WHATSAPP_APP_SECRET` sea el de la app correcta (*Logs* muestra "Bad signature" si no) |
