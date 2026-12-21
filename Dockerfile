FROM node:24-bookworm-slim
WORKDIR /app
RUN mkdir -p /data && chown node:node /data
COPY package.json package-lock.json ./
RUN npm ci --omit=dev --ignore-scripts
COPY server.js restore.cjs import-postgres.cjs games.json ./
COPY lib/ lib/
COPY public/ public/
RUN node lib/verify-release.js
USER node
ENV PORT=3000 ARENA_LIVE=1
CMD ["node","server.js"]
