# Railway는 이 파일로 서버를 만든다. (Render는 render.yaml을 쓰므로 영향 없음)
FROM node:24-slim
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --include=dev
COPY . .
RUN npm run build
ENV HOST=0.0.0.0 ONLINE_ONLY=1
CMD ["node","server.js"]
