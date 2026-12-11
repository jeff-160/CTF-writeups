FROM node:22-slim

ENV PORT=3000
WORKDIR /app

RUN apt-get update && apt-get install -y \
    sqlite3 \
    && rm -rf /var/lib/apt/lists/*

COPY . .
RUN npm install --omit=dev
RUN npm install dompurify jsdom

RUN mkdir -p uploads data


EXPOSE $PORT
CMD ["node", "server.js"]
