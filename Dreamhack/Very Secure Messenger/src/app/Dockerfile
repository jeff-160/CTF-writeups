FROM node:24-alpine

WORKDIR /usr/src/app

COPY ./app/package*.json ./

RUN npm install --production

COPY ./app .

CMD node index.js
