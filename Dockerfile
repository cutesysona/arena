FROM node:24-bookworm-slim
WORKDIR /app
RUN mkdir -p /data && chown node:node /data
COPY package.json package-lock.json ./
RUN npm ci --omit=dev --ignore-scripts
COPY server.js games.json ./
COPY lib/ lib/
COPY public/ public/
USER node
ENV PORT=3000 ARENA_LIVE=1
CMD ["node","server.js"]
