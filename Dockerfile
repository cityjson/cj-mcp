# Build stage
FROM node:24-alpine AS builder

# Install pnpm
RUN corepack enable && corepack prepare pnpm@9 --activate

WORKDIR /app

# Copy package files
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY packages/spec-converter/package.json ./packages/spec-converter/
COPY packages/mcp-server/package.json ./packages/mcp-server/

# Install dependencies
RUN pnpm install --frozen-lockfile

# Copy source files
COPY tsconfig.base.json ./
COPY biome.json ./
COPY packages/spec-converter/ ./packages/spec-converter/
COPY packages/mcp-server/ ./packages/mcp-server/

# Build all packages
RUN pnpm build

# Prune dev dependencies and prepare for production
RUN pnpm prune --prod

# Runtime stage
FROM node:24-alpine AS runtime

WORKDIR /app

# Copy package files for module resolution
COPY --from=builder /app/package.json ./
COPY --from=builder /app/pnpm-workspace.yaml ./
COPY --from=builder /app/packages/mcp-server/package.json ./packages/mcp-server/

# Copy node_modules (production only)
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/packages/mcp-server/node_modules ./packages/mcp-server/node_modules

# Copy built files
COPY --from=builder /app/packages/mcp-server/dist ./packages/mcp-server/dist

# Copy specs
COPY specs ./specs

# Set environment variables
ENV TRANSPORT=http
ENV PORT=8080
ENV CITYJSON_SPECS_PATH=/app/specs

EXPOSE 8080

# Run the MCP server
CMD ["node", "packages/mcp-server/dist/index.js"]
