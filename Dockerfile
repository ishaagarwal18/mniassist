# syntax=docker/dockerfile:1
FROM node:24-alpine AS build
WORKDIR /src
COPY package.json package-lock.json ./
RUN --mount=type=cache,target=/root/.npm npm ci --prefer-offline --no-audit --no-fund
COPY . .
# production (default), staging or development: each points at its own API (src/environments).
ARG BUILD_CONFIGURATION=production
RUN --mount=type=cache,target=/src/.angular/cache npx ng build --configuration "$BUILD_CONFIGURATION"
# A small page per public address, so shared links preview that page.
RUN node scripts/write-page-previews.mjs

FROM nginx:1.27-alpine AS web
# A template: the image's entrypoint fills in ${API_UPSTREAM} at start-up. docker-compose's API is "api";
# on AWS the stack sets the API's public address (https://api.<domain>), reached through the load balancer.
ENV API_UPSTREAM=http://api:8080
COPY nginx.conf /etc/nginx/templates/default.conf.template
COPY web-security-headers.conf /etc/nginx/snippets/web-security-headers.conf
COPY --from=build /src/dist/autoreach-web/browser /usr/share/nginx/html
EXPOSE 80
