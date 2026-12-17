# syntax=docker/dockerfile:1
# Church System — imagen de producción: backend Node + frontend Vite + landing.
# El backend sirve estáticos desde ../frontend/dist y ../landing (ver src/server.js),
# por eso se conserva el layout /app/{backend,frontend,landing} con cwd /app/backend.

FROM node:20-bookworm-slim AS build
RUN corepack enable && corepack prepare pnpm@9.15.5 --activate
WORKDIR /app
COPY frontend/package.json frontend/pnpm-lock.yaml ./frontend/
RUN pnpm --dir frontend install --frozen-lockfile --prod=false
COPY frontend ./frontend
RUN pnpm --dir frontend build

FROM node:20-bookworm-slim AS runtime
RUN apt-get update \
 && apt-get install -y --no-install-recommends ca-certificates \
 && rm -rf /var/lib/apt/lists/* \
 && corepack enable && corepack prepare pnpm@9.15.5 --activate
ENV NODE_ENV=production \
    PORT=4000
WORKDIR /app
COPY backend/package.json backend/pnpm-lock.yaml backend/pnpm-workspace.yaml ./backend/
RUN pnpm --dir backend install --frozen-lockfile --prod
COPY backend/src ./backend/src
COPY backend/public ./backend/public
COPY backend/ssl ./backend/ssl
COPY backend/migrations ./backend/migrations
COPY --from=build /app/frontend/dist ./frontend/dist
COPY landing ./landing
RUN mkdir -p /app/backend/uploads/fotos /app/backend/uploads/documentos \
 && chown -R node:node /app/backend/uploads
WORKDIR /app/backend
USER node
EXPOSE 4000
HEALTHCHECK --interval=30s --timeout=5s --start-period=25s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:'+(process.env.PORT||4000)+'/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"
CMD ["node", "src/server.js"]
