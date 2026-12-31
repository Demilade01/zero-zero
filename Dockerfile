# Stage 1: Build shared, server, and Vite client
FROM node:22-alpine AS builder
WORKDIR /app

COPY shared ./shared
COPY server/package*.json ./server/
COPY client/package*.json ./client/

RUN npm --prefix server ci && npm --prefix client ci

COPY server ./server
COPY client ./client

RUN npm --prefix server run build && npm --prefix client run build

# Stage 2: Minimal production runtime serving API, WebSocket (/ws), and static client
FROM node:22-alpine AS runner
WORKDIR /app

ENV NODE_ENV=production
ENV PORT=3001
ENV DATA_DIR=/data

COPY shared/package.json ./shared/package.json
COPY server/package*.json ./server/
RUN npm --prefix server ci --omit=dev

COPY --from=builder /app/server/dist ./server/dist
COPY --from=builder /app/client/dist ./client/dist

RUN mkdir -p /data && chown -R node:node /app /data
USER node

EXPOSE 3001

HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD wget -qO- http://127.0.0.1:3001/health || exit 1

CMD ["node", "server/dist/server/src/index.js"]
