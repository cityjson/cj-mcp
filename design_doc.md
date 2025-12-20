# CityJSON Specification MCP Server - Design Document

## 1. Overview

### 1.1 Purpose

This project develops an MCP (Model Context Protocol) server that provides AI assistants with structured access to the CityJSON specification. The CityJSON specification at https://www.cityjson.org/specs/2.0.1/ is comprehensive but not optimized for LLM consumption. This MCP server enables AI to fetch specific parts of the specification on demand, improving context efficiency and response accuracy.

### 1.2 Goals

- Convert the CityJSON Bikeshed specification into chapter-separated Markdown files
- Build an MCP server that exposes these chapters through well-defined tools
- Support both local (stdio) and remote (HTTP) transport modes
- Maintain a clean, maintainable monorepo structure

---

## 2. Project Structure

### 2.1 Monorepo Layout

```
cityjson-spec-mcp/
├── package.json                 # Root workspace configuration
├── pnpm-workspace.yaml          # pnpm workspace definition
├── biome.json                   # Shared Biome config (linter/formatter)
├── tsconfig.base.json           # Shared TypeScript configuration
├── .gitmodules                  # Git submodule configuration
├── README.md                    # Project documentation
│
├── vendor/
│   └── cityjson-specs/          # Git submodule (CityJSON spec repo)
│       └── cityjson.bs          # Source Bikeshed file
│
├── packages/
│   ├── spec-converter/          # Bikeshed → HTML → Markdown converter
│   │   ├── package.json
│   │   ├── tsconfig.json
│   │   ├── vite.config.ts
│   │   └── src/
│   │       ├── index.ts         # CLI entry point
│   │       ├── convert.ts       # Conversion orchestration
│   │       ├── html-chunker.ts  # HTML section extraction
│   │       ├── markdown.ts      # Turndown wrapper + custom rules
│   │       └── types.ts         # Type definitions
│   │
│   └── mcp-server/              # MCP server implementation
│       ├── package.json
│       ├── tsconfig.json
│       ├── vite.config.ts
│       └── src/
│           ├── index.ts         # Entry point (transport selection)
│           ├── server.ts        # McpServer initialization
│           ├── config.ts        # Configuration management
│           ├── tools/
│           │   ├── index.ts     # Tool registration
│           │   ├── read-outline.ts
│           │   └── read-chapter.ts
│           ├── services/
│           │   ├── spec-loader.ts   # Specification file loading
│           │   └── chapter-index.ts # Chapter index management
│           ├── schemas/
│           │   └── tool-schemas.ts  # Zod schemas for tool inputs
│           ├── types.ts         # Shared type definitions
│           └── constants.ts     # Constants (paths, limits, etc.)
│
├── specs/                       # Generated specification files
│   ├── index.json               # Chapter index (root JSON)
│   ├── intermediate.html        # Bikeshed HTML output (gitignored)
│   └── chapters/                # Individual chapter Markdown files
│       ├── introduction.md
│       ├── metadata.md
│       ├── city-objects.md
│       └── ...
│
└── scripts/
    └── convert-spec.ts          # Script to run spec conversion
```

### 2.2 Workspace Configuration

**pnpm-workspace.yaml**

```yaml
packages:
  - "packages/*"
```

**Root package.json** (key sections)

```json
{
  "name": "cityjson-spec-mcp",
  "private": true,
  "type": "module",
  "scripts": {
    "build": "pnpm -r build",
    "dev": "pnpm -r dev",
    "lint": "biome check .",
    "lint:fix": "biome check --write .",
    "format": "biome format --write .",
    "convert-spec": "pnpm --filter spec-converter run convert",
    "start:stdio": "pnpm --filter mcp-server run start:stdio",
    "start:http": "pnpm --filter mcp-server run start:http"
  },
  "devDependencies": {
    "@biomejs/biome": "^1.9.0",
    "typescript": "^5.6.0"
  }
}
```

**.gitignore** (relevant entries)

```gitignore
# Generated/intermediate files
specs/intermediate.html

# Build outputs
**/dist/
**/node_modules/
```

---

## 3. Package: spec-converter

### 3.1 Purpose

Converts the CityJSON Bikeshed specification into:

1. Individual chapter Markdown files
2. A root JSON index file listing all chapters with metadata

### 3.2 Architecture

Uses a two-stage conversion pipeline:

```
┌─────────────┐     uvx bikeshed     ┌──────────┐     turndown      ┌──────────────┐
│  .bs file   │ ─────────────────►   │  .html   │ ─────────────►    │  .md chunks  │
│ (submodule) │                      │          │                   │  + index.json│
└─────────────┘                      └──────────┘                   └──────────────┘
```

**Why this approach?**

- Bikeshed handles its own complex syntax natively
- HTML provides clean, well-structured intermediate format
- Turndown is battle-tested for HTML→Markdown conversion
- No need for custom Bikeshed parser

### 3.3 Git Submodule Setup

The CityJSON specs repository is added as a git submodule:

```bash
# Add submodule (one-time setup)
git submodule add https://github.com/cityjson/specs.git vendor/cityjson-specs

# Clone with submodules
git clone --recurse-submodules <repo-url>

# Update submodule to latest
git submodule update --remote vendor/cityjson-specs
```

**Directory structure:**

```
cityjson-spec-mcp/
├── vendor/
│   └── cityjson-specs/          # Git submodule
│       └── cityjson.bs          # Source Bikeshed file
├── packages/
│   └── spec-converter/
└── specs/                       # Generated output
```

### 3.4 Conversion Pipeline

**Stage 1: Bikeshed → HTML**

Uses `uvx` to run Bikeshed without global installation:

```bash
uvx bikeshed spec vendor/cityjson-specs/cityjson.bs specs/intermediate.html
```

**Stage 2: HTML → Chunked Markdown**

Uses Turndown (https://github.com/mixmark-io/turndown) to convert HTML sections to Markdown:

```typescript
import TurndownService from "turndown";
import { JSDOM } from "jsdom";

const turndown = new TurndownService({
  headingStyle: "atx",
  codeBlockStyle: "fenced",
});
```

### 3.5 Module Structure (Simplified)

```
packages/spec-converter/
├── package.json
├── tsconfig.json
├── src/
│   ├── index.ts           # CLI entry point
│   ├── convert.ts         # Main conversion orchestration
│   ├── html-chunker.ts    # Split HTML by sections/chapters
│   ├── markdown.ts        # Turndown wrapper with custom rules
│   └── types.ts           # Type definitions
```

| Module            | Responsibility                                                      |
| ----------------- | ------------------------------------------------------------------- |
| `index.ts`        | CLI entry, calls bikeshed via child_process, orchestrates pipeline  |
| `convert.ts`      | Main conversion logic, coordinates chunking and output              |
| `html-chunker.ts` | Parse HTML DOM, extract sections by heading level                   |
| `markdown.ts`     | Configure Turndown, add custom rules for CityJSON-specific elements |
| `types.ts`        | Shared types (Chapter, ChapterIndex, etc.)                          |

### 3.6 Output

**specs/index.json** (Chapter Index)

```json
{
  "version": "2.0.1",
  "source": "https://www.cityjson.org/specs/2.0.1/",
  "generated_at": "2025-01-15T12:00:00Z",
  "chapters": [
    {
      "id": "introduction",
      "title": "Introduction",
      "path": "chapters/introduction.md",
      "order": 1,
      "sections": ["overview", "design-goals", "file-extension"]
    },
    {
      "id": "metadata",
      "title": "Metadata",
      "path": "chapters/metadata.md",
      "order": 2,
      "sections": ["reference-system", "transform", "geographicalExtent"]
    }
  ]
}
```

**specs/chapters/\*.md** (Individual Chapters)

```markdown
# Metadata

## Reference System

The CityJSON file must contain...

## Transform

The `transform` object allows...
```

### 3.7 HTML Chunking Strategy

1. **Parse HTML**: Use JSDOM to parse Bikeshed output
2. **Identify Chapters**: Find top-level `<section>` elements or split by `<h2>` headings
3. **Extract Content**: For each chapter, extract inner HTML
4. **Convert to Markdown**: Apply Turndown to each chunk
5. **Build Index**: Collect chapter metadata (id, title, sections) into index.json

### 3.8 Turndown Customization

Custom rules may be needed for:

- Code blocks with syntax highlighting
- Definition lists (`<dl>`, `<dt>`, `<dd>`)
- Bikeshed-specific elements (notes, warnings, examples)
- Internal links (convert to relative markdown links or anchors)

```typescript
// Example: Custom rule for Bikeshed notes
turndown.addRule("bikeshedNote", {
  filter: (node) => node.classList?.contains("note"),
  replacement: (content) => `> **Note:** ${content}\n\n`,
});
```

---

## 4. Package: mcp-server

### 4.1 Server Configuration

**src/config.ts**

```typescript
interface ServerConfig {
  name: string; // "cityjson-spec-mcp-server"
  version: string; // Server version
  specsPath: string; // Path to specs directory
  transport: "stdio" | "http";
  httpPort?: number; // Default: 3000
}
```

Configuration sources (priority order):

1. Environment variables (`CITYJSON_SPECS_PATH`, `PORT`, `TRANSPORT`)
2. CLI arguments
3. Default values

### 4.2 Tool Definitions

#### Tool: `cityjson_read_spec_outline`

Returns the specification outline including all chapters and their sections.

**Input Schema**

```typescript
const ReadOutlineInputSchema = z
  .object({
    include_sections: z
      .boolean()
      .default(true)
      .describe("Include section headings within each chapter"),
  })
  .strict();
```

**Output**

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
    // ...
  ]
}
```

**Annotations**

```typescript
{
  readOnlyHint: true,
  destructiveHint: false,
  idempotentHint: true,
  openWorldHint: false
}
```

#### Tool: `cityjson_read_spec_chapter`

Returns the full specification content for a specific chapter.

**Input Schema**

```typescript
const ReadChapterInputSchema = z
  .object({
    chapter: z
      .string()
      .min(1)
      .describe(
        "Chapter identifier (e.g., 'metadata', 'city-objects', 'geometry-objects')"
      ),
  })
  .strict();
```

**Output**

- Success: Full Markdown content of the chapter
- Error: Helpful message with list of valid chapter IDs

**Annotations**

```typescript
{
  readOnlyHint: true,
  destructiveHint: false,
  idempotentHint: true,
  openWorldHint: false
}
```

### 4.3 Module Responsibilities

| Module                      | Responsibility                                     |
| --------------------------- | -------------------------------------------------- |
| `index.ts`                  | Entry point, transport selection based on env/args |
| `server.ts`                 | McpServer initialization, tool registration        |
| `config.ts`                 | Configuration loading and validation               |
| `tools/read-outline.ts`     | Implementation of outline tool                     |
| `tools/read-chapter.ts`     | Implementation of chapter tool                     |
| `services/spec-loader.ts`   | Load and cache specification files                 |
| `services/chapter-index.ts` | Parse and query chapter index                      |
| `schemas/tool-schemas.ts`   | Zod schemas for all tool inputs                    |
| `types.ts`                  | Shared TypeScript interfaces                       |
| `constants.ts`              | Paths, character limits, error messages            |

### 4.4 Transport Modes

**stdio (Local)**

```typescript
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";

const transport = new StdioServerTransport();
await server.connect(transport);
```

**HTTP (Remote)**

```typescript
import { StreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/streamableHttp.js";
import express from "express";

const app = express();
app.use(express.json());

app.post("/mcp", async (req, res) => {
  const transport = new StreamableHTTPServerTransport({
    sessionIdGenerator: undefined,
    enableJsonResponse: true,
  });
  res.on("close", () => transport.close());
  await server.connect(transport);
  await transport.handleRequest(req, res, req.body);
});

app.listen(config.httpPort);
```

---

## 5. Coding Guidelines

### 5.1 TypeScript Standards

```json
// tsconfig.base.json
{
  "compilerOptions": {
    "target": "ES2022",
    "module": "ESNext",
    "moduleResolution": "bundler",
    "strict": true,
    "noUncheckedIndexedAccess": true,
    "noImplicitOverride": true,
    "esModuleInterop": true,
    "skipLibCheck": true,
    "declaration": true,
    "declarationMap": true,
    "sourceMap": true
  }
}
```

**Key rules**:

- No `any` type - use `unknown` with type guards
- Explicit return types on all exported functions
- Use `readonly` for immutable data
- Prefer `interface` over `type` for object shapes

### 5.2 Biome Configuration

```json
// biome.json
{
  "$schema": "https://biomejs.dev/schemas/1.9.0/schema.json",
  "organizeImports": {
    "enabled": true
  },
  "linter": {
    "enabled": true,
    "rules": {
      "recommended": true,
      "complexity": {
        "noExcessiveCognitiveComplexity": "error"
      },
      "style": {
        "noNonNullAssertion": "error",
        "useConst": "error"
      },
      "suspicious": {
        "noExplicitAny": "error"
      }
    }
  },
  "formatter": {
    "enabled": true,
    "indentStyle": "space",
    "indentWidth": 2,
    "lineWidth": 100
  }
}
```

### 5.3 Error Handling

```typescript
// Pattern for tool handlers
async function handleReadChapter(
  params: ReadChapterInput
): Promise<ToolResult> {
  try {
    const chapter = await specLoader.loadChapter(params.chapter);

    if (!chapter) {
      const validChapters = await specLoader.listChapterIds();
      return {
        isError: true,
        content: [
          {
            type: "text",
            text: `Chapter '${
              params.chapter
            }' not found. Valid chapters: ${validChapters.join(", ")}`,
          },
        ],
      };
    }

    return {
      content: [{ type: "text", text: chapter.content }],
    };
  } catch (error) {
    return {
      isError: true,
      content: [
        {
          type: "text",
          text: `Error loading chapter: ${
            error instanceof Error ? error.message : "Unknown error"
          }`,
        },
      ],
    };
  }
}
```

### 5.4 File Naming Conventions

| Type         | Convention  | Example               |
| ------------ | ----------- | --------------------- |
| Source files | kebab-case  | `spec-loader.ts`      |
| Type files   | kebab-case  | `types.ts`            |
| Constants    | kebab-case  | `constants.ts`        |
| Test files   | `*.test.ts` | `spec-loader.test.ts` |

### 5.5 Import Organization

```typescript
// 1. Node built-ins
import { readFile } from "node:fs/promises";
import path from "node:path";

// 2. External dependencies
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";

// 3. Internal modules (absolute paths)
import { ServerConfig } from "./config.js";
import { SpecLoader } from "./services/spec-loader.js";

// 4. Types (type-only imports)
import type { Chapter, ChapterIndex } from "./types.js";
```

---

## 6. Dependencies

### 6.1 Root Workspace

```json
{
  "devDependencies": {
    "@biomejs/biome": "^1.9.0",
    "typescript": "^5.6.0"
  }
}
```

### 6.2 spec-converter

```json
{
  "dependencies": {
    "turndown": "^7.2.0",
    "jsdom": "^25.0.0"
  },
  "devDependencies": {
    "@types/turndown": "^5.0.0",
    "@types/jsdom": "^21.0.0",
    "vite": "^6.0.0",
    "vite-node": "^2.0.0"
  }
}
```

**Note:** Bikeshed is invoked via `uvx bikeshed` (requires `uv` installed on system), not as an npm dependency.

### 6.3 mcp-server

```json
{
  "dependencies": {
    "@modelcontextprotocol/sdk": "^1.25.0",
    "zod": "^3.25.0",
    "express": "^4.21.0"
  },
  "devDependencies": {
    "@types/express": "^4.17.0",
    "@types/node": "^22.0.0",
    "vite": "^6.0.0",
    "vite-node": "^2.0.0"
  }
}
```

---

## 7. Build & Development

### 7.1 Initial Setup

```bash
# Clone with submodules
git clone --recurse-submodules <repo-url>
cd cityjson-spec-mcp

# Or if already cloned without submodules
git submodule update --init --recursive

# Install dependencies
pnpm install

# Ensure uv is installed (for bikeshed)
# macOS/Linux: curl -LsSf https://astral.sh/uv/install.sh | sh
# Or: pip install uv
```

### 7.2 Build Commands

```bash
# Build all packages
pnpm build

# Build specific package
pnpm --filter mcp-server build
```

### 7.3 Spec Conversion Workflow

```bash
# Update submodule to latest spec (optional)
git submodule update --remote vendor/cityjson-specs

# Run full conversion pipeline
pnpm convert-spec

# This executes:
# 1. uvx bikeshed spec vendor/cityjson-specs/cityjson.bs specs/intermediate.html
# 2. Node script to chunk HTML and convert to Markdown
```

### 7.4 Development Workflow

```bash
# Start MCP server (stdio mode - for local testing)
pnpm start:stdio

# Start MCP server (HTTP mode - for remote access)
pnpm start:http

# Lint and format
pnpm lint
pnpm lint:fix
pnpm format

# Test with MCP Inspector
npx @modelcontextprotocol/inspector
```

### 7.5 Vite Configuration

```typescript
// packages/mcp-server/vite.config.ts
import { defineConfig } from "vite";
import { resolve } from "node:path";

export default defineConfig({
  build: {
    lib: {
      entry: resolve(__dirname, "src/index.ts"),
      formats: ["es"],
      fileName: "index",
    },
    rollupOptions: {
      external: [/^node:/, "@modelcontextprotocol/sdk", "express", "zod"],
    },
    target: "node20",
    outDir: "dist",
  },
});
```

---

## 8. Testing Strategy

### 8.1 Test Categories

1. **Unit Tests**: Individual functions (parser, converter, spec-loader)
2. **Integration Tests**: Tool handlers with mock file system
3. **E2E Tests**: Full MCP protocol communication via MCP Inspector

### 8.2 Testing Tools

- Use `vitest` (Vite-native test runner)
- MCP Inspector for protocol testing: `npx @modelcontextprotocol/inspector`

### 8.3 Test File Location

```
packages/mcp-server/
├── src/
│   └── services/
│       ├── spec-loader.ts
│       └── spec-loader.test.ts  # Co-located tests
```

---

## 9. Deployment Considerations

### 9.1 stdio Mode (Claude Desktop, Cursor, etc.)

```json
// Claude Desktop config example
{
  "mcpServers": {
    "cityjson-spec": {
      "command": "node",
      "args": ["/path/to/cityjson-spec-mcp/packages/mcp-server/dist/index.js"],
      "env": {
        "TRANSPORT": "stdio",
        "CITYJSON_SPECS_PATH": "/path/to/specs"
      }
    }
  }
}
```

### 9.2 HTTP Mode (Remote Server)

```bash
# Environment variables
export TRANSPORT=http
export PORT=3000
export CITYJSON_SPECS_PATH=/app/specs

# Start server
node dist/index.js
```

---

## 10. Future Extensions

### 10.1 Potential Additional Tools

- `cityjson_search_spec`: Full-text search across specification
- `cityjson_get_schema`: Return JSON Schema for specific CityJSON objects
- `cityjson_validate_example`: Validate JSON snippets against spec

### 10.2 Version Management

- Support multiple CityJSON spec versions (1.1, 2.0, 2.0.1)
- Add version parameter to tools
- Maintain separate spec directories per version

---

## Appendix A: Expected Chapter IDs

Based on CityJSON 2.0.1 specification structure:

| Chapter ID           | Title              |
| -------------------- | ------------------ |
| `introduction`       | Introduction       |
| `cityjson-object`    | CityJSON Object    |
| `city-objects`       | City Objects       |
| `geometry-objects`   | Geometry Objects   |
| `geometry-templates` | Geometry Templates |
| `appearance`         | Appearance         |
| `metadata`           | Metadata           |
| `transform`          | Transform          |
| `extensions`         | Extensions         |
| `versioning`         | Versioning         |

_Note: Final chapter IDs will be determined during spec conversion based on actual document structure._

---

## Appendix B: Tool Description Templates

### cityjson_read_spec_outline

```
Returns the table of contents for the CityJSON specification.

Use this tool to discover available chapters and their structure before
fetching specific chapter content. This helps identify which chapter
contains the information you need.

Returns:
  - version: CityJSON specification version
  - total_chapters: Number of available chapters
  - chapters: Array of chapter metadata including:
    - id: Chapter identifier for use with cityjson_read_spec_chapter
    - title: Human-readable chapter title
    - order: Chapter sequence number
    - sections: List of section headings within the chapter

Example response:
{
  "version": "2.0.1",
  "total_chapters": 10,
  "chapters": [
    {"id": "metadata", "title": "Metadata", "order": 7, "sections": [...]}
  ]
}
```

### cityjson_read_spec_chapter

```
Returns the full specification content for a specific CityJSON chapter.

Use cityjson_read_spec_outline first to discover valid chapter IDs.

Args:
  - chapter (string): Chapter identifier (e.g., "metadata", "geometry-objects")

Returns:
  - Full Markdown content of the requested chapter

Error Handling:
  - If chapter not found, returns list of valid chapter IDs

Examples:
  - Get geometry specification: chapter="geometry-objects"
  - Get metadata rules: chapter="metadata"
  - Get extension format: chapter="extensions"
```
