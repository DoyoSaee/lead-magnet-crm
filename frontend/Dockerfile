FROM node:24-slim AS builder
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
# /api를 전달할 주소는 빌드할 때 정해진다.
ENV BACKEND_URL=http://backend:4000
RUN npm run build

FROM node:24-slim
WORKDIR /app
ENV NODE_ENV=production BACKEND_URL=http://backend:4000 HOSTNAME=0.0.0.0 PORT=3000
COPY --from=builder --chown=node:node /app/public ./public
COPY --from=builder --chown=node:node /app/.next/standalone ./
COPY --from=builder --chown=node:node /app/.next/static ./.next/static
USER node
EXPOSE 3000
CMD ["node", "server.js"]
