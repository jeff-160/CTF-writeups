FROM node:24.22.1-alpine3.24 AS base
FROM base AS deps

RUN apk add --no-cache chromium && rm -rf /var/lib/apt/lists/*

FROM base AS build
WORKDIR /app

ENV PUPPETEER_SKIP_DOWNLOAD=true
COPY ./src /app
RUN npm install -g pnpm && pnpm i && pnpm build && pnpm prune --prod

FROM deps AS prod
WORKDIR /app

ENV PUPPETEER_SKIP_DOWNLOAD=true
COPY --from=build /app /app
COPY ./flag.txt /flag.txt

EXPOSE 5173

ENV NODE_ENV=production
CMD ["node", "server.js"]
