FROM node:24-bookworm-slim AS build
WORKDIR /app
RUN apt-get update && apt-get install -y --no-install-recommends openssl ca-certificates && rm -rf /var/lib/apt/lists/*
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
RUN DATABASE_URL=postgresql://unused:unused@127.0.0.1:5432/nala npm run db:generate && npm run build

FROM build AS api
ENV NODE_ENV=production
USER node
EXPOSE 3010
CMD ["npm", "run", "start:api"]

FROM caddy:2-alpine AS web
COPY deploy/Caddyfile /etc/caddy/Caddyfile
COPY --from=build /app/dist /srv
