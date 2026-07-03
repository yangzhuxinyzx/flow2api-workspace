FROM node:20-alpine

WORKDIR /app

COPY package.json ./
COPY server.mjs ./
COPY index.html ./
COPY src ./src

ENV NODE_ENV=production
ENV PORT=38001
ENV FLOW2API_BASE_URL=http://127.0.0.1:38000

EXPOSE 38001

CMD ["node", "server.mjs"]
