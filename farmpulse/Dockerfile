# Build the React/Vite frontend.
FROM node:22-alpine AS frontend-build
WORKDIR /app/client
COPY client/package.json client/package-lock.json ./
RUN npm ci
COPY client/ ./
RUN npm run build

# Install production-only API dependencies.
FROM node:22-alpine AS api-deps
WORKDIR /app/server
COPY server/package.json server/package-lock.json ./
RUN npm ci --omit=dev

# Express/Mongoose API runtime.
FROM node:22-alpine AS api-runtime
ENV NODE_ENV=production PORT=5001
WORKDIR /app/server
COPY --from=api-deps /app/server/node_modules ./node_modules
COPY server/package.json ./package.json
COPY server/src ./src
COPY server/data ./data
RUN mkdir -p uploads && chown -R node:node /app/server
USER node
EXPOSE 5001
CMD ["node", "src/index.js"]

# Static frontend served by nginx; API and asset requests proxy to the API service.
FROM nginx:alpine AS web-runtime
COPY --from=frontend-build /app/client/dist/ /usr/share/nginx/html/
COPY docker/nginx.conf /etc/nginx/conf.d/default.conf
EXPOSE 8080
