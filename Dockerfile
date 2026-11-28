FROM node:22-alpine AS build

WORKDIR /workspace

COPY shared/ ./shared/

WORKDIR /workspace/client

COPY package.json package-lock.json ./

RUN npm ci --ignore-scripts

COPY src/ ./src/
COPY index.html tsconfig.json vite.config.ts ./

RUN npm run build

FROM nginx:alpine

COPY --from=build /workspace/client/dist /usr/share/nginx/html
COPY nginx.conf /etc/nginx/conf.d/default.conf

EXPOSE 80
