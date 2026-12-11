# baki — Aprende inglés en 5 minutos al día

Aplicación móvil (**iOS, Android y Web** con Expo + React Native) y sitio web (**Astro**) para practicar inglés todos los días con **Baki**, un compañero interactivo de panadería y café que evoluciona contigo mientras mejoras tu speaking, listening, reading y writing.

## Qué incluye

| Sección / pantalla | Qué hace |
|---|---|
| **Hoy** | Ruta diaria estilo camino serpenteante con tu compañero Baki, meta diaria, semana de 7 puntos, racha, Cofre Diario, Retos Extra y Cazador de Spanglish. |
| **Cofre Diario** | 6 palabras nuevas cada día adaptadas a tu nivel (A1–C2): phrasal verb, verb, slang, adjective, idiom y vocabulario útil, con tarjeta táctil, audio US/UK normal y lento, quiz, práctica en voz alta y álbum guardado. |
| **Islas (72 unidades A1–C2)** | Mapa de 12 unidades por nivel con vocabulario en tarjetas, gramática visual en fórmulas, situaciones reales, reading, listening, speaking, writing y quiz final a pantalla completa con barra de progreso. |
| **Compañero Baki** | 10 siluetas flat originales (**Ponqué, Empanada, Arepa, Cupcake, Pandebono, Croissant, Torta, Dona, Tinto y Galleta**) con animaciones fluidas (incluyendo Rive), saludo por burbujas de texto y **evolución real en 5 etapas**: nacen en su forma de origen (`Grano → Tinto`, `Maíz → Arepa`, `Bolita → Dona`, `Quesito → Pandebono`, `Cacao → Ponqué`, etc.), pasan a su etapa peque con chupón animado y desbloquean accesorios personalizados al crecer a **Joven**. |
| **Menú lateral** | Perfil del jugador, tarjeta grande animada de racha (encendida con Baki celebrando o apagada con Baki triste), Ajustes, Guía rápida y Privacidad. |
| **Minijuegos y Voice Arena** | Palabra Veloz, Oído Fino, Arma la Frase, Encuentra el Error y sesiones de conversación en voz con evaluación en vivo. |

## Motor híbrido: local + IA opcional

- **Sin configurar claves**, la app funciona 100% offline con el motor local (`packages/shared/src/practice/text-coach.ts`) con ~50 reglas de errores típicos de hispanohablantes, métricas de fluidez y voz del dispositivo.
- **Con el servidor de IA (`apps/api`)**, se activan:
  - **Corrección y roleplay con IA** (`LLM_PROVIDER=gemini` o `LLM_PROVIDER=anthropic`).
  - **Transcripción y pronunciación** con **Google Gemini** (`gemini-transcribe-1` / Flash-Lite) y/o **Microsoft Azure AI Speech** (evaluación fonética palabra por palabra y streaming por WebSocket).
  - **Voz neuronal expresiva** vía Azure Neural TTS con fallback automático a la voz del dispositivo.
  - Protección mediante `APP_ACCESS_KEY`, rate limiting por IP y permiso explícito del usuario antes de enviar voz o texto.

## Cómo ejecutarlo

```bash
npm install
```

### App móvil / vista web (Expo)

```bash
# Vista web en navegador
npm run dev:web

# Expo Go / iOS / Android
npm run dev:mobile
```

### Servidor de IA (puerto 4000)

Copia `.env.example` a `.env`, configura tus claves (`GEMINI_API_KEY`, `AZURE_SPEECH_KEY`, `ANTHROPIC_API_KEY`, etc.) y ejecuta:

```bash
npm run dev:api
```

### Sitio web (Astro)

```bash
npm run dev:site
```

### Pruebas y verificación de tipos

```bash
npm test && npm run typecheck
```

## Estructura del monorepo

```text
packages/shared/   Identidad Baki (10 siluetas + 10 orígenes), tokens, contenido A1–C2, unidades y motor de corrección
apps/mobile/       App móvil y web en Expo + React Native (pantallas, BakiBuddy, animaciones Rive, audio)
apps/api/          Backend de IA (Gemini, Azure Speech/TTS, Voice Arena, Roleplay, seguridad HTTP/WS)
apps/web/          Sitio web en Astro + islas React
docs/              Especificaciones de producto, privacidad y guías de publicación en tiendas
supabase/          Migraciones y seed de base de datos
```

## Banco de contenido y documentación

- Importar contenido actualizado desde `BancodeVocabulario.txt`:
  ```bash
  node packages/shared/scripts/import-experience-bank.mjs
  ```
- Guía de despliegue de IA y compilación móvil: [`docs/05_ia_y_celulares.md`](./docs/05_ia_y_celulares.md)
- Publicación en App Store / Play Store: [`docs/07_publicacion_tiendas.md`](./docs/07_publicacion_tiendas.md)
- Política de privacidad: [`docs/privacidad.md`](./docs/privacidad.md)
