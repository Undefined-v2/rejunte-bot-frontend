# Rejunte — Frontend

Interfaz web de **Rejunte**, un chat de cocina donde contás o mostrás qué ingredientes tenés en tu heladera o alacena —con **texto, fotos, video o audio**— y recibís recetas posibles para preparar con lo que ya tenés en casa.

Podés seguir la conversación con contexto (por ejemplo, *"algo sin horno"* o *"soy vegetariano"*), guardar distintas sesiones con tus recetas en el dispositivo y cambiar entre chats mientras la IA termina de responder.

---

## Funcionalidades principales

- **Chat multimodal estilo WhatsApp**:
  - **Texto**: composer auto-ajustable con soporte para pegar imágenes (`Ctrl+V`) y arrastrar archivos sobre el chat.
  - **Foto**: visor de cámara en vivo integrado (`getUserMedia`) o subida desde galería, con optimización/conversión automática a JPEG (≤ 1600 px) en el cliente.
  - **Video**: adjuntado y previsualización de videos MP4.
  - **Audio**: grabación directa desde el micrófono con Web Audio API + `AudioWorklet` codificada a **WAV mono 16 kHz** (`grabacion.wav`, límite 2 min) y reproductor integrado con waveform, búsqueda y velocidad (`1x / 1.5x / 2x`).
- **Progreso en vivo por SSE**: consume `POST /api/chat/messages/stream` leyendo `Server-Sent Events` (`progress`, `result`, `error` y heartbeats `: ping`), con soporte de cancelación (`AbortController`) y reintento sin perder el borrador.
- **Múltiples chats en caché**: lista de sesiones guardadas en `localStorage` con título automático según la receta, contador de recetas guardadas, resolución en segundo plano al cambiar de chat y eliminación confirmada con `<dialog>` nativo.
- **Tarjetas de recetas claras**: tiempo, dificultad, porciones, ingredientes que tenés, faltantes destacados (o *"¡Tenés todo!"*), pasos colapsables y botón para copiar la receta.
- **Mobile-first + vista desktop**: pantalla completa en celular y marco de iPhone protagonista en desktop, con soporte automático de modo claro y oscuro (`prefers-color-scheme`).

---

## Stack

- **Next.js 16** (App Router + Turbopack) + **React 19** + **TypeScript**
- **Tailwind CSS 4**
- **pnpm** como gestor de paquetes
- **fetch** nativo + parser SSE propio (`ReadableStream`)
- **Vitest + Testing Library** para tests unitarios y de componentes

---

## Arquitectura

El proyecto sigue una estructura **feature-based** dentro de `src/`:

```text
src/
├── app/                              # Routing, layout y estilos globales de Next.js
│   ├── globals.css
│   ├── layout.tsx
│   └── page.tsx
├── features/
│   ├── chat/                         # Chat, sesiones, SSE, validación de archivos y composer
│   │   ├── index.ts
│   │   ├── types.ts
│   │   ├── api/                      # chatApi.ts, mockChatApi.ts, sse.ts + __tests__
│   │   ├── hooks/                    # useChat.ts + __tests__
│   │   ├── lib/                      # storage.ts, validateFiles.ts + __tests__
│   │   └── components/               # ChatPage, ChatHeader, ChatListView, MessageList, composer/
│   ├── recipes/                      # Presentación de recetas e ingredientes
│   │   ├── index.ts
│   │   ├── types.ts
│   │   └── components/               # RecipeCard, IngredientChips + __tests__
│   └── media/                        # Cámara en vivo, grabación WAV y reproductor de audio
│       ├── index.ts
│       ├── components/               # CameraCaptureModal, AudioPlayer
│       ├── hooks/                    # useAudioRecorder.ts
│       └── lib/                      # wav.ts + __tests__
├── shared/                           # Primitivas UI compartidas (ConfirmDialog, IPhoneFrame)
└── test/
    └── setup.ts
```

---

## Cómo correrlo

### 1. Instalar dependencias

```bash
pnpm install
```

### 2. Configurar variables de entorno

Copiá `.env.example` a `.env.local` (o `.env`):

```env
# URL del backend en producción. En desarrollo dejar vacía para usar el proxy /api de Next.js
NEXT_PUBLIC_API_BASE_URL=

# "true" para probar todo el flujo (incluido el progreso) sin backend ni NVIDIA_API_KEY
NEXT_PUBLIC_USE_MOCK=false

# Destino del proxy /api en desarrollo (por defecto http://localhost:8080)
API_PROXY_TARGET=http://localhost:8080
```

En desarrollo, `next.config.ts` redirige `/api/*` hacia `API_PROXY_TARGET` (`http://localhost:8080`).

### 3. Levantar el servidor de desarrollo

```bash
pnpm dev
```

Abrí [http://localhost:3000](http://localhost:3000).

---

## Scripts disponibles

| Comando | Descripción |
| --- | --- |
| `pnpm dev` | Inicia el servidor de desarrollo en `localhost:3000` |
| `pnpm build` | Compila la aplicación para producción y verifica tipos |
| `pnpm start` | Corre el build de producción |
| `pnpm lint` | Ejecuta ESLint |
| `pnpm test` | Corre la suite de tests con Vitest |
| `pnpm test:watch` | Corre Vitest en modo watch |

---

## Integración con el backend

- **`POST /api/chat/messages/stream`** (`multipart/form-data`, `Accept: text/event-stream, application/problem+json`): recibe `text` (hasta 2000 caracteres), `files` (hasta 5 archivos) y `conversationId` opcional. Devuelve eventos SSE `progress`, `result` y `error`.
- **`DELETE /api/chat/conversations/{conversationId}`**: limpia la conversación en el servidor al eliminar un chat.
- **Formatos y límites validados en cliente**: JPG, PNG, GIF, MP4, WAV, MP3 y FLAC; máximo 5 archivos por mensaje, 20 MB por archivo y 50 MB en total.
