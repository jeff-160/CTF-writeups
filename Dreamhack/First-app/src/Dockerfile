FROM node:22-alpine

ENV NODE_ENV=production

WORKDIR /app

COPY challenge/package*.json ./
RUN npm install --omit=dev

COPY challenge .

EXPOSE 8000

CMD ["npm", "start"]
