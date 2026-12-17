# Frontend production image: build with Vite, serve with nginx (SPA + /api proxy).
FROM node:20-bookworm-slim AS build

WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund --force

COPY index.html vite.config.js ./
COPY public ./public
COPY src ./src

# In Docker the browser calls the same origin, so nginx proxies /api to the backend.
ARG VITE_API_BASE_URL=/api
ARG VITE_APP_NAME=CampusFix
ARG VITE_APP_URL=/
ENV VITE_API_BASE_URL=$VITE_API_BASE_URL \
    VITE_APP_NAME=$VITE_APP_NAME \
    VITE_APP_URL=$VITE_APP_URL

RUN npm run build

FROM nginx:1.27-alpine

COPY docker/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html

EXPOSE 80
