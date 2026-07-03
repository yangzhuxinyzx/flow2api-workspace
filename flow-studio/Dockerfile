# flow-studio 生产镜像（零依赖纯 Node http）
FROM node:20-alpine

WORKDIR /app

COPY server.mjs ./
COPY dist ./dist

ENV NODE_ENV=production
ENV PORT=38001
# 容器内通过 docker network 别名访问 flow2api（容器内端口 8000）
ENV FLOW2API_BASE_URL=http://flow2api:8000

EXPOSE 38001

CMD ["node", "server.mjs"]
