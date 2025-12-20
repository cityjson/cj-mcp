# CityJSON Specification MCP Server - Refactoring Handout

**Date:** December 20, 2025
**Status:** Current implementation needs restructuring to match design document
**Priority:** High - Complete architectural change required

---

## Executive Summary

The current implementation is a **schema-based MCP server** that queries CityJSON JSON Schemas. However, the design document specifies a **specification document server** that converts Bikeshed documentation to Markdown chapters and serves them via MCP tools.

This handout outlines what needs to change to align with the design document.

---

## Current State vs. Desired State

### Current Implementation ❌

```
cityjson-spec-mcp/
├── src/
│   ├── index.ts           # Schema-based MCP server
│   └── schema-loader.ts   # Loads JSON Schemas
├── schemas/
│   └── cityjson-specs/    # Git submodule (JSON schemas)
└── package.json           # npm-based, single package
```

**Current Tools:**
- `get_object_type` - Query CityJSON object type schemas
- `get_geometry_type` - Query geometry type schemas
- `list_city_objects` - List all object types
- `list_geometry_types` - List all geometry types
- `search_spec` - (Placeholder)

### Desired Architecture ✅

```
cityjson-spec-mcp/
├── pnpm-workspace.yaml
├── biome.json
├── tsconfig.base.json
├── vendor/
│   └── cityjson-specs/    # Git submodule (Bikeshed .bs file)
├── packages/
│   ├── spec-converter/    # NEW: Bikeshed → Markdown
│   └── mcp-server/        # REFACTORED: Serves chapters
├── specs/                 # NEW: Generated Markdown files
│   ├── index.json
│   └── chapters/
└── scripts/
    └── convert-spec.ts
```

**Desired Tools:**
- `cityjson_read_spec_outline` - Get table of contents
- `cityjson_read_spec_chapter` - Get specific chapter content

---

## Changes Required

### 1. Project Infrastructure Changes

#### 1.1 Move to pnpm Workspace Monorepo

**Create:**
```yaml
# pnpm-workspace.yaml
packages:
  - "packages/*"
```

**Update root package.json:**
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

#### 1.2 Add Biome for Linting/Formatting

**Create biome.json:**
```json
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

#### 1.3 Create Shared TypeScript Config

**Create tsconfig.base.json:**
```json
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

#### 1.4 Reorganize Git Submodule

**Action Required:**
```bash
# Move submodule from schemas/cityjson-specs to vendor/cityjson-specs
git mv schemas/cityjson-specs vendor/cityjson-specs
git submodule update --init --recursive
```

---

### 2. Package: spec-converter (NEW)

**Purpose:** Convert CityJSON Bikeshed specification to Markdown chapters

#### 2.1 Directory Structure

```
packages/spec-converter/
├── package.json
├── tsconfig.json
├── vite.config.ts
└── src/
    ├── index.ts           # CLI entry point
    ├── convert.ts         # Main conversion logic
    ├── html-chunker.ts    # Parse HTML, extract chapters
    ├── markdown.ts        # Turndown wrapper
    └── types.ts           # Type definitions
```

#### 2.2 Package.json

```json
{
  "name": "@cityjson-spec-mcp/spec-converter",
  "version": "0.1.0",
  "type": "module",
  "main": "dist/index.js",
  "bin": {
    "convert-spec": "dist/index.js"
  },
  "scripts": {
    "build": "vite build",
    "dev": "vite build --watch",
    "convert": "node dist/index.js"
  },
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

#### 2.3 Implementation Tasks

**src/types.ts:**
```typescript
export interface Chapter {
  id: string;
  title: string;
  path: string;
  order: number;
  sections: string[];
  content?: string;
}

export interface ChapterIndex {
  version: string;
  source: string;
  generated_at: string;
  chapters: Chapter[];
}

export interface ConversionConfig {
  bikeshedPath: string;
  outputDir: string;
  intermediateHtml: string;
}
```

**src/index.ts:**
- Execute `uvx bikeshed spec vendor/cityjson-specs/cityjson.bs specs/intermediate.html`
- Call conversion pipeline
- Error handling and logging

**src/html-chunker.ts:**
- Parse HTML using JSDOM
- Extract chapters by `<h2>` headings or `<section>` elements
- Build chapter metadata (id, title, sections)
- Return structured chapter data

**src/markdown.ts:**
- Configure Turndown with:
  - `headingStyle: "atx"`
  - `codeBlockStyle: "fenced"`
- Add custom rules:
  - Bikeshed notes (`.note` class) → blockquotes
  - Bikeshed examples → code blocks
  - Definition lists (`<dl>`, `<dt>`, `<dd>`)
  - Internal links → markdown anchors

**src/convert.ts:**
- Orchestrate: HTML chunking → Markdown conversion
- Generate `specs/index.json`
- Write `specs/chapters/*.md` files

#### 2.4 Output Format

**specs/index.json:**
```json
{
  "version": "2.0.1",
  "source": "https://www.cityjson.org/specs/2.0.1/",
  "generated_at": "2025-12-20T12:00:00Z",
  "chapters": [
    {
      "id": "introduction",
      "title": "Introduction",
      "path": "chapters/introduction.md",
      "order": 1,
      "sections": ["overview", "design-goals"]
    }
  ]
}
```

**specs/chapters/introduction.md:**
```markdown
# Introduction

## Overview

CityJSON is a JSON-based encoding for...

## Design Goals

The format was designed to...
```

---

### 3. Package: mcp-server (REFACTOR)

**Purpose:** Serve specification chapters via MCP tools

#### 3.1 Directory Structure

```
packages/mcp-server/
├── package.json
├── tsconfig.json
├── vite.config.ts
└── src/
    ├── index.ts                    # Entry point (transport selection)
    ├── server.ts                   # McpServer initialization
    ├── config.ts                   # Configuration management
    ├── types.ts                    # Shared types
    ├── constants.ts                # Constants
    ├── tools/
    │   ├── index.ts                # Tool registration
    │   ├── read-outline.ts         # Outline tool
    │   └── read-chapter.ts         # Chapter tool
    ├── services/
    │   ├── spec-loader.ts          # Load markdown files
    │   └── chapter-index.ts        # Parse index.json
    └── schemas/
        └── tool-schemas.ts         # Zod schemas
```

#### 3.2 Package.json

```json
{
  "name": "@cityjson-spec-mcp/server",
  "version": "0.1.0",
  "type": "module",
  "main": "dist/index.js",
  "bin": {
    "cityjson-spec-mcp": "dist/index.js"
  },
  "scripts": {
    "build": "vite build",
    "dev": "vite build --watch",
    "start:stdio": "node dist/index.js",
    "start:http": "TRANSPORT=http node dist/index.js"
  },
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

#### 3.3 Implementation Tasks

**src/config.ts:**
```typescript
export interface ServerConfig {
  name: string;
  version: string;
  specsPath: string;
  transport: "stdio" | "http";
  httpPort?: number;
}

export function loadConfig(): ServerConfig {
  return {
    name: "cityjson-spec-mcp-server",
    version: "0.1.0",
    specsPath: process.env.CITYJSON_SPECS_PATH || "./specs",
    transport: (process.env.TRANSPORT as "stdio" | "http") || "stdio",
    httpPort: process.env.PORT ? parseInt(process.env.PORT) : 3000,
  };
}
```

**src/services/chapter-index.ts:**
```typescript
export class ChapterIndexService {
  private index: ChapterIndex | null = null;

  async loadIndex(specsPath: string): Promise<ChapterIndex> {
    // Read and parse specs/index.json
    // Cache result
  }

  getChapterById(id: string): Chapter | undefined {
    // Query by chapter ID
  }

  listChapterIds(): string[] {
    // Return all chapter IDs
  }
}
```

**src/services/spec-loader.ts:**
```typescript
export class SpecLoader {
  private cache: Map<string, string> = new Map();

  async loadChapter(specsPath: string, chapterId: string): Promise<string> {
    // Check cache
    // Read from specs/chapters/{chapterId}.md
    // Cache and return
  }
}
```

**src/schemas/tool-schemas.ts:**
```typescript
import { z } from "zod";

export const ReadOutlineInputSchema = z.object({
  include_sections: z.boolean().default(true)
    .describe("Include section headings within each chapter"),
}).strict();

export const ReadChapterInputSchema = z.object({
  chapter: z.string().min(1)
    .describe("Chapter identifier (e.g., 'metadata', 'city-objects')"),
}).strict();
```

**src/tools/read-outline.ts:**
```typescript
export async function handleReadOutline(
  params: { include_sections?: boolean },
  indexService: ChapterIndexService
): Promise<ToolResult> {
  const index = await indexService.loadIndex();

  return {
    content: [{
      type: "text",
      text: JSON.stringify({
        version: index.version,
        total_chapters: index.chapters.length,
        chapters: params.include_sections
          ? index.chapters
          : index.chapters.map(c => ({ ...c, sections: undefined }))
      }, null, 2)
    }]
  };
}
```

**src/tools/read-chapter.ts:**
```typescript
export async function handleReadChapter(
  params: { chapter: string },
  specLoader: SpecLoader,
  indexService: ChapterIndexService
): Promise<ToolResult> {
  try {
    const content = await specLoader.loadChapter(config.specsPath, params.chapter);

    return {
      content: [{ type: "text", text: content }]
    };
  } catch (error) {
    const validChapters = indexService.listChapterIds();
    return {
      isError: true,
      content: [{
        type: "text",
        text: `Chapter '${params.chapter}' not found. Valid chapters: ${validChapters.join(", ")}`
      }]
    };
  }
}
```

**src/server.ts:**
```typescript
export function createServer(config: ServerConfig): McpServer {
  const server = new McpServer(
    { name: config.name, version: config.version },
    { capabilities: { tools: {} } }
  );

  const indexService = new ChapterIndexService();
  const specLoader = new SpecLoader();

  // Register cityjson_read_spec_outline
  server.registerTool("cityjson_read_spec_outline", {
    description: "Returns the table of contents for the CityJSON specification",
    inputSchema: ReadOutlineInputSchema,
  }, async (params) => handleReadOutline(params, indexService));

  // Register cityjson_read_spec_chapter
  server.registerTool("cityjson_read_spec_chapter", {
    description: "Returns the full specification content for a specific chapter",
    inputSchema: ReadChapterInputSchema,
  }, async (params) => handleReadChapter(params, specLoader, indexService));

  return server;
}
```

**src/index.ts:**
```typescript
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { StreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/streamableHttp.js";
import express from "express";

const config = loadConfig();
const server = createServer(config);

if (config.transport === "stdio") {
  const transport = new StdioServerTransport();
  await server.connect(transport);
  console.error("CityJSON Spec MCP Server running on stdio");
} else {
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
  console.error(`CityJSON Spec MCP Server running on http://localhost:${config.httpPort}`);
}
```

---

### 4. Code to Remove

**Delete these files:**
- `src/index.ts` (current schema-based implementation)
- `src/schema-loader.ts` (schema parsing logic)
- `package.json` (replace with workspace structure)
- `tsconfig.json` (replace with package-specific configs)

**Keep these files (update content):**
- `AGENTS.md` ✅ (already updated)
- `CLAUDE.md` (symlink, auto-updates)
- `todo.md` ✅ (already updated)
- `README.md` (needs updating for new architecture)
- `.gitignore` (needs updating)

---

### 5. Migration Checklist

#### Phase 1: Infrastructure
- [ ] Install pnpm globally: `npm install -g pnpm`
- [ ] Create `pnpm-workspace.yaml`
- [ ] Update root `package.json` for workspace
- [ ] Create `biome.json`
- [ ] Create `tsconfig.base.json`
- [ ] Move submodule: `git mv schemas/cityjson-specs vendor/cityjson-specs`
- [ ] Update `.gitignore` to include `specs/intermediate.html`

#### Phase 2: spec-converter Package
- [ ] Create `packages/spec-converter/` directory structure
- [ ] Create `package.json`, `tsconfig.json`, `vite.config.ts`
- [ ] Implement `src/types.ts`
- [ ] Implement `src/markdown.ts` (Turndown setup)
- [ ] Implement `src/html-chunker.ts` (HTML parsing)
- [ ] Implement `src/convert.ts` (orchestration)
- [ ] Implement `src/index.ts` (CLI entry)
- [ ] Test Bikeshed execution (requires `uv` installed)
- [ ] Test full conversion pipeline

#### Phase 3: mcp-server Package
- [ ] Create `packages/mcp-server/` directory structure
- [ ] Create `package.json`, `tsconfig.json`, `vite.config.ts`
- [ ] Implement `src/types.ts`, `src/constants.ts`
- [ ] Implement `src/config.ts`
- [ ] Implement `src/services/chapter-index.ts`
- [ ] Implement `src/services/spec-loader.ts`
- [ ] Implement `src/schemas/tool-schemas.ts`
- [ ] Implement `src/tools/read-outline.ts`
- [ ] Implement `src/tools/read-chapter.ts`
- [ ] Implement `src/server.ts`
- [ ] Implement `src/index.ts` (both transports)

#### Phase 4: Integration & Testing
- [ ] Run `pnpm install` at root
- [ ] Run `pnpm build` to build all packages
- [ ] Run `pnpm convert-spec` to generate markdown
- [ ] Test with MCP Inspector (stdio): `npx @modelcontextprotocol/inspector pnpm start:stdio`
- [ ] Test with MCP Inspector (HTTP): `npx @modelcontextprotocol/inspector pnpm start:http`
- [ ] Verify tool responses match expected format

#### Phase 5: Documentation & Cleanup
- [ ] Update README.md with new architecture
- [ ] Delete old source files (`src/index.ts`, `src/schema-loader.ts`)
- [ ] Create CONTRIBUTING.md
- [ ] Add examples directory
- [ ] Run `pnpm lint:fix` and `pnpm format`

---

### 6. Key Differences Summary

| Aspect | Current | Desired |
|--------|---------|---------|
| **Architecture** | Single npm package | pnpm workspace monorepo |
| **Data Source** | JSON Schemas | Bikeshed specification document |
| **Conversion** | None (schemas used directly) | Bikeshed → HTML → Markdown |
| **Tools** | Schema queries (5 tools) | Chapter queries (2 tools) |
| **Build** | TypeScript → npm build | Vite build for each package |
| **Linting** | None | Biome (linter + formatter) |
| **Submodule Path** | `schemas/cityjson-specs` | `vendor/cityjson-specs` |
| **Transport** | stdio only | stdio + HTTP |

---

### 7. Testing Strategy

**Unit Tests** (to add):
- spec-converter: HTML chunking logic
- spec-converter: Markdown conversion with custom rules
- mcp-server: ChapterIndexService.getChapterById()
- mcp-server: SpecLoader caching

**Integration Tests:**
- Full conversion pipeline end-to-end
- MCP tool execution with mock filesystem

**E2E Tests:**
- Test with MCP Inspector in both modes
- Verify chapter content matches Bikeshed output

---

### 8. Dependencies to Install

**System Requirements:**
- Node.js >= 18.0.0
- pnpm (install globally)
- `uv` for running Bikeshed: `curl -LsSf https://astral.sh/uv/install.sh | sh`

**New npm Packages:**
- `@biomejs/biome`: Linter/formatter
- `turndown`: HTML → Markdown conversion
- `jsdom`: HTML parsing
- `express`: HTTP server for HTTP transport
- `vite`: Build tool for both packages

---

### 9. Environment Variables

```bash
# Required for HTTP mode
export TRANSPORT=http
export PORT=3000

# Optional: override specs directory
export CITYJSON_SPECS_PATH=/custom/path/to/specs
```

---

### 10. Expected Timeline

- **Phase 1 (Infrastructure)**: 2-4 hours
- **Phase 2 (spec-converter)**: 8-12 hours
- **Phase 3 (mcp-server)**: 8-12 hours
- **Phase 4 (Integration)**: 4-6 hours
- **Phase 5 (Documentation)**: 2-4 hours

**Total Estimated Time**: 24-38 hours for one developer

---

## Questions to Resolve

1. **Bikeshed File Location**: The design doc assumes `vendor/cityjson-specs/cityjson.bs` exists. Verify this file path in the submodule.

2. **Chapter ID Generation**: How should chapter IDs be generated? Options:
   - Slugify heading text ("City Objects" → "city-objects")
   - Use `<section id="...">` attributes if present
   - Use heading order ("chapter-1", "chapter-2", etc.)

3. **Turndown Custom Rules**: Which Bikeshed-specific elements need custom handling? Review the HTML output to identify patterns.

4. **Version Management**: Should we support multiple CityJSON versions immediately, or add it later?

5. **HTTP Transport**: Is HTTP transport needed for initial release, or can we defer it?

---

## Contact

For questions or clarifications on this refactoring:
- Review the [design_doc.md](design_doc.md) for complete specifications
- Check [AGENTS.md](AGENTS.md) for architecture overview
- See [todo.md](todo.md) for detailed task breakdown

---

**Document Version**: 1.0
**Last Updated**: December 20, 2025
