FROM node:22-slim

WORKDIR /app
ENV PORT=4000

RUN apt-get update && apt-get install -y \
    ca-certificates \
    firefox-esr \
    libnss3 libx11-xcb1 libxcomposite1 libxdamage1 libxfixes3 \
    libxrandr2 libatk1.0-0 libgtk-3-0 libgbm1 libasound2 && \
    rm -rf /var/lib/apt/lists/*

COPY . .
RUN mv flag / && \
    chmod 444 /flag

RUN npm install --omit=dev

EXPOSE $PORT
CMD ["node", "server.js"]