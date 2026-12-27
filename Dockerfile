FROM node:24-alpine AS build
WORKDIR /web
COPY package*.json ./
RUN npm ci --no-audit --no-fund
COPY index.html vite.config.js ./
COPY src/ src/
COPY public/ public/
COPY test/ test/
RUN npm test && npm run build

FROM nginx:stable-alpine
COPY deploy/nginx.conf /etc/nginx/nginx.conf
COPY --from=build /web/dist/ /srv/web/
USER 101:101
ENTRYPOINT ["nginx"]
CMD ["-g", "daemon off;"]
