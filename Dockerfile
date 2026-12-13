# Church System — imagen para Fly.io (build remoto, no requiere Docker local).
# Los pasos replican el buildCommand de render.yaml (pnpm 9.15.5 + Node 20.20.2).
FROM node:20.20.2-slim AS build
WORKDIR /app
RUN corepack enable && corepack prepare pnpm@9.15.5 --activate

COPY frontend/package.json frontend/pnpm-lock.yaml ./frontend/
RUN pnpm --dir frontend install --frozen-lockfile --prod=false
COPY frontend ./frontend
RUN pnpm --dir frontend build

COPY backend/package.json backend/pnpm-lock.yaml ./backend/
RUN pnpm --dir backend install --frozen-lockfile --prod=false

FROM node:20.20.2-slim AS runtime
ENV NODE_ENV=production
WORKDIR /app/backend
COPY --from=build /app/backend ./backend
COPY --from=build /app/frontend/dist ./frontend/dist
# Uploads: UPLOAD_DIR debe apuntar al volumen de Fly (ver fly.toml, /data).
CMD ["node", "src/server.js"]
EXPOSE 4000
