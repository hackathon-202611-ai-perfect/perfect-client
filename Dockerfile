FROM node:22-alpine AS build

WORKDIR /app

COPY package.json package-lock.json ./
COPY shared/ ./shared/

RUN npm ci --ignore-scripts

COPY src/ ./src/
COPY index.html tsconfig.json vite.config.ts ./

RUN npx vite build

FROM nginx:alpine

COPY --from=build /app/dist /usr/share/nginx/html
COPY nginx.conf /etc/nginx/conf.d/default.conf

EXPOSE 80
