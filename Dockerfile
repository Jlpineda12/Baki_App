# Baki — Despliegue todo-en-uno (PWA instalable + Servidor de IA) en una sola URL HTTPS
# Compatible con Google Cloud Run, Railway, Render y Fly.io.
#
#   Cloud Run:  gcloud run deploy baki --source . --region us-central1 --allow-unauthenticated
#
# Variables de entorno en la nube (NUNCA dentro de la imagen):
#   SCHOOL_ACCESS_CODE=COLEGIO2026      (código privado que piden a los estudiantes 1 sola vez)
#   SCHOOL_NAME="Colegio ..."           (opcional, aparece en la pantalla de bienvenida)
#   APP_ACCESS_KEY=...                  (clave interna de protección de IA; se entrega solo tras validar el código)
#   LLM_PROVIDER=gemini
#   GEMINI_API_KEY=...
#   AZURE_SPEECH_KEY=...
#   AZURE_SPEECH_REGION=...

# Etapa 1: compila la PWA de Baki (apps/mobile/dist)
FROM node:22-slim AS pwa-builder
WORKDIR /app

COPY package.json package-lock.json tsconfig.base.json ./
COPY packages/shared/package.json packages/shared/
COPY apps/api/package.json apps/api/
COPY apps/mobile/package.json apps/mobile/
RUN npm ci --no-audit --no-fund

COPY packages/shared packages/shared
COPY apps/mobile apps/mobile
# 2 procesos de Metro en vez de uno por núcleo: ~1 GB de memoria en lugar de ~1,9 GB
# (los planes pequeños de Render se quedaban sin memoria al construir).
RUN NODE_OPTIONS=--max-old-space-size=1536 npm --workspace=@lingopulse/mobile run build:pwa:ci

# Etapa 2: imagen final liviana (API de IA + ffmpeg + PWA estática en el mismo origen HTTPS)
FROM node:22-slim
RUN apt-get update \
  && apt-get install -y --no-install-recommends ffmpeg ca-certificates \
  && rm -rf /var/lib/apt/lists/*

WORKDIR /app

COPY package.json package-lock.json tsconfig.base.json ./
COPY packages/shared/package.json packages/shared/
COPY apps/api/package.json apps/api/
COPY apps/mobile/package.json apps/mobile/
RUN npm ci --workspace @lingopulse/api --workspace @lingopulse/shared --include-workspace-root=false --no-audit --no-fund

COPY packages/shared packages/shared
COPY apps/api apps/api
COPY --from=pwa-builder /app/apps/mobile/dist /app/apps/mobile/dist

ENV PORT=8080 NODE_ENV=production
EXPOSE 8080
CMD ["npm", "run", "start", "--workspace", "@lingopulse/api"]
