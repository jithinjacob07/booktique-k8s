# ---- Build the React app ----
FROM node:20-alpine AS build
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build

# ---- Serve static files with unprivileged nginx ----
FROM nginxinc/nginx-unprivileged:1.27-alpine
# Rendered to /etc/nginx/conf.d/default.conf at start-up, with ${BACKEND_URL} substituted
COPY default.conf.template /etc/nginx/templates/default.conf.template
ENV BACKEND_URL=http://backend:5000
COPY --from=build /app/dist /usr/share/nginx/html
EXPOSE 8080
