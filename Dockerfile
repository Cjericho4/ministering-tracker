# Build stage
FROM node:22-alpine AS builder

WORKDIR /app

COPY package*.json ./
RUN npm ci

COPY . .
RUN npm run build

# Production stage
FROM node:22-alpine

WORKDIR /app

# Install production dependencies only
COPY package*.json ./
RUN npm ci --omit=dev

# Copy built app
COPY --from=builder /app/build ./build
COPY --from=builder /app/package.json ./

# Create data directory
RUN mkdir -p /app/data

ENV NODE_ENV=production
ENV DB_PATH=/app/data/ministering.db
ENV PORT=3000

EXPOSE 3000

CMD ["node", "build"]
