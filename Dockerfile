FROM node:22-slim AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
RUN npm run build

FROM node:22-slim AS runtime
WORKDIR /app
ENV NODE_ENV=production
COPY package.json package-lock.json ./
RUN npm ci --omit=dev
COPY --from=build /app/dist ./dist

# Cloud Run sets PORT itself and routes traffic to it; server.ts reads
# process.env.PORT with a local-dev fallback of 3000.
EXPOSE 8080
CMD ["node", "dist/server.cjs"]
