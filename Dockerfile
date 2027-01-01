# syntax=docker/dockerfile:1
FROM node:24-bookworm-slim AS dependencies
WORKDIR /app
COPY package.json package-lock.json ./
RUN --mount=type=secret,id=proxy_ca \
    if [ -f /run/secrets/proxy_ca ]; then export NODE_EXTRA_CA_CERTS=/run/secrets/proxy_ca; fi; \
    npm ci --no-fund --no-audit

FROM dependencies AS api
ENV NODE_ENV=production
COPY src/data.js src/progress.js src/daily.js src/questionBank.js src/workshops.js src/responses.js src/foundations.js src/lumni.js src/aventures.js src/constructions.js src/groupe.js ./src/
COPY server ./server
EXPOSE 3000
CMD ["node", "server/index.js"]

FROM dependencies AS build
COPY index.html tele.html vite.config.js ./
COPY src ./src
COPY public ./public
RUN npm run build

FROM caddy:2.10.2-alpine AS web
RUN setcap -r /usr/bin/caddy
COPY deploy/Caddyfile /etc/caddy/Caddyfile
COPY --from=build /app/dist /srv
EXPOSE 8080
