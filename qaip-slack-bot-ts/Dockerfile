FROM node:24-slim
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
CMD ["node_modules/.bin/tsx", "src/main.ts"]
