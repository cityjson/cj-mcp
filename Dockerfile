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

# Runtime stage
FROM node:24-alpine AS runtime

WORKDIR /app

# Copy built files and specs
COPY --from=builder /app/packages/mcp-server/dist ./packages/mcp-server/dist
COPY --from=builder /app/packages/mcp-server/package.json ./packages/mcp-server/
COPY --from=builder /app/node_modules ./node_modules
COPY specs ./specs

# Set environment variables
ENV TRANSPORT=http
ENV PORT=8080
ENV CITYJSON_SPECS_PATH=/app/specs

EXPOSE 8080

# Run the MCP server
CMD ["node", "packages/mcp-server/dist/index.js"]
