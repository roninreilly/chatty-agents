FROM node:24-bookworm-slim
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --omit=dev --omit=optional --ignore-scripts && npm cache clean --force && mkdir /data && chown node:node /data
COPY src/backup.js src/server.js src/store.js src/protocol.js ./src/
ENV NODE_ENV=production HOST=0.0.0.0 PORT=8787 DB_PATH=/data/chatty.sqlite TRUST_CADDY=1
USER node
HEALTHCHECK --interval=30s --timeout=5s --start-period=5s --retries=3 CMD ["node","-e","fetch('http://127.0.0.1:8787/health').then(r=>process.exit(r.ok?0:1))"]
CMD ["node","src/server.js"]
