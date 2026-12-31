FROM node:24-slim AS base
# Prisma가 마이그레이션할 때 쓴다.
RUN apt-get update && apt-get install -y --no-install-recommends openssl && rm -rf /var/lib/apt/lists/*
WORKDIR /app

FROM base AS builder
# npm ci가 끝나면 스키마와 tsconfig를 보고 Prisma 클라이언트를 만든다.
COPY package.json package-lock.json prisma7.config.ts tsconfig.json ./
COPY prisma ./prisma
RUN npm ci
COPY . .
RUN npm run build && npm prune --omit=dev --ignore-scripts

FROM base
ENV NODE_ENV=production
COPY --from=builder --chown=node:node /app/package.json /app/prisma7.config.ts ./
COPY --from=builder --chown=node:node /app/prisma ./prisma
COPY --from=builder --chown=node:node /app/node_modules ./node_modules
COPY --from=builder --chown=node:node /app/dist ./dist
USER node
EXPOSE 4000
CMD ["sh", "-c", "npx prisma migrate deploy && exec node dist/main"]
