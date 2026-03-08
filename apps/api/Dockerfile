FROM node:20-alpine

WORKDIR /usr/src/app

ENV NODE_ENV=production

COPY package*.json ./
RUN npm install --omit=dev

COPY src ./src
COPY sql ./sql

EXPOSE 8080

CMD ["node", "src/server.js"]

