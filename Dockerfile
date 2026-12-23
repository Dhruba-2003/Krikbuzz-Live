FROM node:24-bookworm-slim
WORKDIR /app
COPY package*.json ./
COPY client/package.json ./client/
COPY server/package.json ./server/
COPY shared/package.json ./shared/
RUN npm ci --include=dev
COPY . .
RUN npm run build && npm prune --omit=dev
ENV NODE_ENV=production
USER node
EXPOSE 4000
CMD ["node", "server/src/server.js"]
