ARG NODE_VERSION=24.12.0
FROM node:${NODE_VERSION} AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY .build.env .env
COPY . .
RUN cp src/data/siteConfig.js.example src/data/siteConfig.js && BUILD_CONFIG_REQUIRED=true npm run build

FROM nginx:1.27-alpine
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/_dist/ /usr/share/nginx/html/
