# Vivia · Bot de WhatsApp para alquileres (demo)

Bot que atiende a candidatos de viviendas en alquiler: les ayuda a encontrar piso, les hace unas preguntas, calcula su encaje con la vivienda y, si llega al mínimo, les ofrece una visita. El propietario ve a los candidatos ordenados en un panel.

Todos los datos son ficticios. Funciona en local sin cuentas ni claves: la conversación se prueba en un simulador web.

## Puesta en marcha

Requiere Node 22 o superior.

**En Windows:** doble clic en `iniciar.cmd`. Instala lo que falte, prepara la base de datos y abre el chat.

**En cualquier sistema:**

```bash
npm install
npm run setup   # crea la base de datos SQLite y carga 5 viviendas de ejemplo
npm run dev
```

- http://localhost:3000/chat: simulador del chat
- http://localhost:3000/dashboard: panel del propietario

Para probarlo: escribe un código (`MADRIDCHAMBERI01`), un nombre, el DNI de ejemplo `12345678Z`, contesta las preguntas y pulsa 📎 para enviar una nómina de prueba.

| Comando | Qué hace |
| --- | --- |
| `npm test` | Pruebas de puntuación, DNI, webhook, firma y horarios |
| `npm run lint` / `npm run typecheck` | Estilo y tipos |
| `npm run build` | Compilación de producción |

## Cómo funciona

```
WhatsApp ──> /api/webhooks/whatsapp ─┐
                                     ├─> lib/conversation/engine.ts ──> SQLite
Simulador ─> /api/chat ──────────────┘
```

El motor no sabe por qué canal llega el mensaje. Cada solicitud guarda su estado y avanza un paso por mensaje:

`IDENTITY` → `QUESTIONS` → `DOCUMENTS` → `DONE` (encaje del 50 % o más) o `REJECTED`

| Carpeta | Contenido |
| --- | --- |
| `lib/conversation` | Motor, búsqueda de vivienda, preguntas, puntuación y acceso a datos |
| `lib/channels` | Formato de WhatsApp, firma del webhook y mensajes repetidos |
| `lib/providers` | Identidad, documentos y reservas |
| `app` | Páginas y API |

## Decisiones

- **Reglas, no IA.** La puntuación es una suma de puntos por respuesta, así que se puede explicar por qué un candidato encaja o no.
- **Respuesta inmediata al webhook.** Se contesta 200 y se procesa después, porque Meta reenvía los webhooks que tardan.
- **Mensajes repetidos.** El id de cada mensaje se guarda con clave única; si llega dos veces, se atiende una.
- **Firma obligatoria en producción.** Sin `WHATSAPP_APP_SECRET`, el webhook rechaza todo.

## Conectar un número de WhatsApp

Copia `.env.example` a `.env`, rellena las variables `WHATSAPP_*` y da de alta `https://<tu-dominio>/api/webhooks/whatsapp` en el panel de Meta. Esta parte necesita una cuenta de Meta y no se ha probado con un número real en esta demo.

## Limitaciones conocidas

- Un mensaje se marca como recibido antes de procesarlo: si algo falla a mitad, no se reintenta.
- Las respuestas no se validan: "no sé" en los ingresos cuenta como 0 puntos.
- Si el candidato pregunta algo durante el cuestionario, el bot lo guarda como respuesta.
- La verificación de documentos es simulada y la del DNI solo comprueba la letra.
- El panel no tiene inicio de sesión, y quien tenga el enlace de una reserva puede abrirla.
- Un descarte es automático: ninguna persona lo revisa.
