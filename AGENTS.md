# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

This is an MCP (Model Context Protocol) server that provides AI assistants with structured access to the CityJSON specification. The project converts the CityJSON Bikeshed specification into chapter-separated Markdown files and exposes them through MCP tools for efficient LLM consumption.

## Architecture

### Monorepo Structure

This project uses a **pnpm workspace monorepo** with two main packages:

1. **spec-converter**: Converts Bikeshed (.bs) → HTML → Markdown chapters
2. **mcp-server**: Serves specification chapters via MCP protocol

### Key Design Principles

- **On-Demand Loading**: AI fetches specific chapters instead of entire spec
- **Two-Stage Conversion**: Bikeshed → HTML (via uvx) → Markdown (via Turndown)
- **Multi-Transport**: Supports both stdio (local) and HTTP (remote) modes
- **Chapter-Based**: Specification split into digestible chapters with metadata

## Project Structure

```
cityjson-spec-mcp/
├── package.json                # Root workspace config
├── pnpm-workspace.yaml         # Workspace definition
├── biome.json                  # Linter/formatter config
├── tsconfig.base.json          # Shared TypeScript config
├── vendor/
│   └── cityjson-specs/         # Git submodule (CityJSON spec repo)
├── packages/
│   ├── spec-converter/         # Bikeshed → Markdown converter
│   └── mcp-server/             # MCP server implementation
├── specs/                      # Generated specification files
│   ├── index.json              # Chapter metadata index
│   └── chapters/               # Individual chapter Markdown files
└── scripts/
    └── convert-spec.ts         # Conversion orchestration
```

## Development Commands

```bash
# Install dependencies (uses pnpm)
pnpm install

# Build all packages
pnpm build

# Build specific package
pnpm --filter mcp-server build
pnpm --filter spec-converter build

# Convert specification (Bikeshed → Markdown)
pnpm convert-spec

# Start MCP server (stdio mode)
pnpm start:stdio

# Start MCP server (HTTP mode)
pnpm start:http

# Lint and format
pnpm lint
pnpm lint:fix
pnpm format

# Development mode with watch
pnpm dev
```

## Package: spec-converter

### Purpose
Converts CityJSON Bikeshed specification into:
- Individual chapter Markdown files (`specs/chapters/*.md`)
- Chapter index metadata (`specs/index.json`)

### Conversion Pipeline
```
.bs file (submodule) → [uvx bikeshed] → .html → [Turndown] → .md chunks + index.json
```

### Key Modules
- `index.ts`: CLI entry, orchestrates bikeshed execution
- `convert.ts`: Main conversion logic
- `html-chunker.ts`: Parse HTML, extract sections by headings
- `markdown.ts`: Turndown wrapper with custom rules for Bikeshed elements
- `types.ts`: Type definitions (Chapter, ChapterIndex)

### Dependencies
- `turndown`: HTML → Markdown conversion
- `jsdom`: HTML parsing
- **External**: `uv` (for running `uvx bikeshed`)

## Package: mcp-server

### Purpose
MCP server that exposes CityJSON specification chapters through tools.

### MCP Tools

#### `cityjson_read_spec_outline`
Returns specification outline with all chapters and sections.

**Input:**
```typescript
{
  include_sections?: boolean  // Default: true
}
```

**Output:**
```json
{
  "version": "2.0.1",
  "total_chapters": 12,
  "chapters": [
    {
      "id": "introduction",
      "title": "Introduction",
      "order": 1,
      "sections": ["overview", "design-goals", "file-extension"]
    }
  ]
}
```

#### `cityjson_read_spec_chapter`
Returns full Markdown content for a specific chapter.

**Input:**
```typescript
{
  chapter: string  // e.g., "metadata", "city-objects"
}
```

**Output:**
- Success: Full Markdown content
- Error: List of valid chapter IDs

### Key Modules
- `index.ts`: Entry point, transport selection
- `server.ts`: McpServer initialization, tool registration
- `config.ts`: Configuration management (env vars, CLI args)
- `tools/read-outline.ts`: Outline tool implementation
- `tools/read-chapter.ts`: Chapter tool implementation
- `services/spec-loader.ts`: Load/cache specification files
- `services/chapter-index.ts`: Parse/query chapter index
- `schemas/tool-schemas.ts`: Zod schemas for tool inputs

### Transport Modes

**stdio (Local - for Claude Desktop, Cursor)**
```typescript
const transport = new StdioServerTransport();
await server.connect(transport);
```

**HTTP (Remote)**
```typescript
const transport = new StreamableHTTPServerTransport({...});
await server.connect(transport);
```

### Configuration

Environment variables (priority order):
1. `CITYJSON_SPECS_PATH`: Path to specs directory
2. `PORT`: HTTP server port (default: 3000)
3. `TRANSPORT`: "stdio" | "http"

## Coding Guidelines

### TypeScript Standards
- **No `any`**: Use `unknown` with type guards
- **Explicit return types** on exported functions
- **Strict mode enabled**: `noUncheckedIndexedAccess`, `noImplicitOverride`
- **Prefer `interface` over `type`** for object shapes

### Biome Configuration
- **Linter**: `noExcessiveCognitiveComplexity`, `noNonNullAssertion`, `noExplicitAny`
- **Formatter**: 2-space indent, 100 char line width

### Import Organization
```typescript
// 1. Node built-ins
import { readFile } from "node:fs/promises";

// 2. External dependencies
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";

// 3. Internal modules
import { SpecLoader } from "./services/spec-loader.js";

// 4. Type-only imports
import type { Chapter } from "./types.js";
```

### File Naming
- Source files: `kebab-case` (e.g., `spec-loader.ts`)
- Test files: `*.test.ts` (e.g., `spec-loader.test.ts`)

## Dependencies

### Root Workspace
- `@biomejs/biome`: Linter/formatter
- `typescript`: ^5.6.0

### spec-converter
- `turndown`: HTML → Markdown
- `jsdom`: HTML parsing
- `vite`: Build tool

### mcp-server
- `@modelcontextprotocol/sdk`: ^1.25.0
- `zod`: Schema validation
- `express`: HTTP server (for HTTP transport)
- `vite`: Build tool

## Git Submodule

The CityJSON specs repository is included as a submodule:

```bash
# Initial clone with submodules
git clone --recurse-submodules <repo-url>

# Update submodule to latest
git submodule update --remote vendor/cityjson-specs
```

## Deployment

### stdio Mode (Claude Desktop)
```json
{
  "mcpServers": {
    "cityjson-spec": {
      "command": "node",
      "args": ["/path/to/packages/mcp-server/dist/index.js"],
      "env": {
        "TRANSPORT": "stdio",
        "CITYJSON_SPECS_PATH": "/path/to/specs"
      }
    }
  }
}
```

### HTTP Mode
```bash
export TRANSPORT=http
export PORT=3000
export CITYJSON_SPECS_PATH=/app/specs
node packages/mcp-server/dist/index.js
```

## Resources

- CityJSON Specification: https://www.cityjson.org/specs/2.0.1/
- MCP Documentation: https://modelcontextprotocol.io/
- CityJSON GitHub: https://github.com/cityjson/specs
- Bikeshed Documentation: https://speced.github.io/bikeshed/
- Turndown: https://github.com/mixmark-io/turndown
