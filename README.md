# Pinina · Pedidos, comandas y agente de IA

Sistema para **Pinina Hamburguesas Smash** (Luján): web de pedidos, agente de IA para WhatsApp y chat web,
panel de comandas para cocina, caja con reportes y gestión de carta.

## Qué incluye

| Ruta | Qué es |
|---|---|
| `/` | Web pública: carta, armado de pedido (retiro/delivery), chat con el agente |
| `/pedido/[id]` | Seguimiento del pedido para el cliente |
| `/panel` | Comandas en vivo: Pagos → En cocina → Listos/en camino → Cerrados. Sonido, ticket, mapa, venta de mostrador, interruptores de bot y de local |
| `/panel/caja` | Ventas, ticket promedio, por medio de pago, canal, tipo y lo más vendido (hoy / 7 / 30 días) |
| `/panel/menu` | **Menú completo**: categorías, productos, opciones y precios (Simple/Doble, 500 ml/1,5 L…), extras; agotar, ordenar, agregar y eliminar |
| `/panel/local` | **Datos del local**: nombre, dirección y ubicación, WhatsApp, alias, horarios y **zonas de envío por distancia** |
| `/api/whatsapp` | Webhook de WhatsApp Cloud API |

El **agente** (AI SDK 7 + AI Gateway) usa herramientas: `ver_carta`, `crear_pedido`, `estado_pedido`.
Los precios y totales los calcula siempre el servidor; el modelo nunca decide un precio.

## Puesta en marcha

```bash
npm install
cp .env.example .env.local     # completar (ver abajo)
npm run dev                    # http://localhost:3000  · panel: /panel (clave "pinina" solo en desarrollo)
```

Sin `DATABASE_URL` usa un Postgres embebido en `.data/`, ideal para probar.

## Publicar en Vercel

1. Subir el proyecto a un repo y conectarlo en Vercel (o `vercel deploy`).
2. **Storage → Marketplace → Neon (Postgres)** y conectarlo al proyecto: agrega `DATABASE_URL`.
3. Variables: `PANEL_KEY` (elegir una buena), `PININA_ALIAS`. El agente usa el AI Gateway por OIDC: no necesita clave en Vercel.
4. Las tablas y la carta inicial se crean solas en el primer request.

## Conectar WhatsApp

1. En Meta for Developers: app de tipo *Business* → producto **WhatsApp** → número de Pinina.
2. Variables: `WHATSAPP_TOKEN` (token permanente de usuario de sistema), `WHATSAPP_PHONE_ID`,
   `WHATSAPP_APP_SECRET`, y un `WHATSAPP_VERIFY_TOKEN` inventado por vos.
3. Webhook: URL `https://TU-DOMINIO/api/whatsapp`, mismo verify token, suscribirse al campo `messages`.
4. Listo: el agente atiende, los pedidos caen al panel y el cliente recibe avisos (en la plancha / listo / en camino).
   Si el cliente manda una foto de comprobante, el pedido se marca para verificar.

## Envío automático por zona

El cliente escribe su dirección y el sistema la ubica en el mapa (OpenStreetMap), mide la distancia al local y aplica la zona y el costo
que definas en `/panel/local`. La zona la decide siempre el servidor. Si no se puede ubicar la dirección, el cliente elige la zona a mano y el pedido
queda marcado "ubicación aproximada" en la comanda.

## Chat: IA y asistente básico

Con créditos en el AI Gateway (o `AGENT_MODEL`) el chat usa Claude. Si el modelo no está disponible, **el chat sigue funcionando** con un asistente
básico incorporado (toma pedidos, cotiza envíos, carta, horarios y estado). `AGENT_MODE=basic` fuerza el asistente básico (sin IA, sin costo).

## Cosas para ajustar al local

- **Todo lo del local** (datos, horarios, zonas, menú) se edita desde el panel: `/panel/local` y `/panel/menu`. `lib/seed.ts` solo carga la carta la primera vez.
- **Tono del agente:** `instrucciones()` en `lib/agent.ts`.

## Pruebas

```bash
PGLITE_DIR=/tmp/pinina-test npx tsx scripts/test-agent.ts   # ciclo del agente con modelo simulado
```
