FROM node:22-bookworm-slim AS dependencies
WORKDIR /app
COPY package*.json ./
RUN npm ci --no-audit --no-fund
FROM dependencies AS frontend
ENV GATEWAY_URL=http://gateway:4000
ENV NEXT_TELEMETRY_DISABLED=1
COPY . .
RUN npm run build
RUN chown -R node:node .next
USER node
CMD ["npm","start"]
