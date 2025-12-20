# CityJSON Specification MCP Server - Todo List

## Phase 1: Project Infrastructure

### Workspace Setup
- [ ] Create `pnpm-workspace.yaml` for monorepo
- [ ] Update root `package.json` with workspace scripts
- [ ] Create `biome.json` for linting/formatting
- [ ] Create `tsconfig.base.json` for shared TypeScript config
- [ ] Update `.gitignore` for workspace structure

### Git Submodule
- [x] Add cityjson-specs as git submodule (already at `schemas/cityjson-specs`)
- [ ] Move submodule from `schemas/cityjson-specs` to `vendor/cityjson-specs`
- [ ] Update submodule path in documentation

## Phase 2: Package - spec-converter

### Setup
- [ ] Create `packages/spec-converter/` directory
- [ ] Create package.json with dependencies (turndown, jsdom, vite)
- [ ] Create tsconfig.json extending base config
- [ ] Create vite.config.ts for build

### Implementation
- [ ] `src/types.ts`: Define Chapter, ChapterIndex, ConversionConfig interfaces
- [ ] `src/index.ts`: CLI entry point, execute uvx bikeshed
- [ ] `src/convert.ts`: Main conversion orchestration
- [ ] `src/html-chunker.ts`: Parse HTML, extract chapters by <h2> or <section>
- [ ] `src/markdown.ts`: Configure Turndown with custom rules
  - [ ] Custom rule for Bikeshed notes (`.note` class)
  - [ ] Custom rule for Bikeshed examples
  - [ ] Custom rule for definition lists
  - [ ] Handle internal links (convert to markdown anchors)
- [ ] Generate `specs/index.json` with chapter metadata
- [ ] Generate `specs/chapters/*.md` files

### Testing
- [ ] Test Bikeshed execution (requires `uv` installed)
- [ ] Test HTML parsing with sample Bikeshed output
- [ ] Test Markdown conversion quality
- [ ] Validate generated index.json structure

## Phase 3: Package - mcp-server

### Setup
- [ ] Create `packages/mcp-server/` directory
- [ ] Create package.json with dependencies (@modelcontextprotocol/sdk, zod, express, vite)
- [ ] Create tsconfig.json extending base config
- [ ] Create vite.config.ts for build

### Core Infrastructure
- [ ] `src/types.ts`: Define ServerConfig, Chapter, ChapterIndex types
- [ ] `src/constants.ts`: Define paths, limits, error messages
- [ ] `src/config.ts`: Configuration loading (env vars, CLI args, defaults)
  - [ ] Load CITYJSON_SPECS_PATH
  - [ ] Load PORT for HTTP mode
  - [ ] Load TRANSPORT mode

### Services
- [ ] `src/services/chapter-index.ts`: ChapterIndex parser
  - [ ] Load and parse specs/index.json
  - [ ] Query methods: getChapterById, listChapterIds, getChapterMetadata
  - [ ] Caching logic
- [ ] `src/services/spec-loader.ts`: Specification file loader
  - [ ] Load chapter markdown files from specs/chapters/
  - [ ] Cache loaded chapters
  - [ ] Error handling for missing files

### Tools
- [ ] `src/schemas/tool-schemas.ts`: Zod schemas
  - [ ] ReadOutlineInputSchema
  - [ ] ReadChapterInputSchema
- [ ] `src/tools/read-outline.ts`: Implement cityjson_read_spec_outline
  - [ ] Load chapter index
  - [ ] Format response with version, total_chapters, chapters array
  - [ ] Handle include_sections parameter
- [ ] `src/tools/read-chapter.ts`: Implement cityjson_read_spec_chapter
  - [ ] Load chapter by ID
  - [ ] Return markdown content
  - [ ] Error handling with valid chapter list
- [ ] `src/tools/index.ts`: Tool registration helper

### Server Implementation
- [ ] `src/server.ts`: McpServer initialization
  - [ ] Create McpServer instance
  - [ ] Register tools using registerTool()
  - [ ] Set tool annotations (readOnlyHint, idempotentHint, etc.)
- [ ] `src/index.ts`: Entry point
  - [ ] Parse config (env vars, CLI args)
  - [ ] Select transport (stdio vs HTTP)
  - [ ] Initialize server
  - [ ] Connect transport

### Transport Implementations
- [ ] stdio transport using StdioServerTransport
- [ ] HTTP transport using StreamableHTTPServerTransport + Express
  - [ ] Set up POST /mcp endpoint
  - [ ] Handle request/response with transport
  - [ ] Proper connection cleanup

## Phase 4: Testing

### Unit Tests
- [ ] spec-converter: HTML chunking logic
- [ ] spec-converter: Markdown conversion
- [ ] mcp-server: ChapterIndex parsing
- [ ] mcp-server: SpecLoader caching
- [ ] mcp-server: Tool schema validation

### Integration Tests
- [ ] Full conversion pipeline (Bikeshed → Markdown)
- [ ] MCP tool execution with mock filesystem
- [ ] Chapter loading and caching

### E2E Tests
- [ ] Test with MCP Inspector (stdio mode)
- [ ] Test with MCP Inspector (HTTP mode)
- [ ] Verify tool responses match expected format

## Phase 5: Migration from Current Code

### Remove/Refactor Existing Code
- [ ] Remove `src/schema-loader.ts` (schema-based approach)
- [ ] Remove `src/index.ts` (current schema-based implementation)
- [ ] Move submodule from `schemas/cityjson-specs` to `vendor/cityjson-specs`
- [ ] Remove schema-based tools (get_object_type, get_geometry_type, etc.)

### Preserve
- [x] Keep AGENTS.md, CLAUDE.md, todo.md (update content)
- [x] Keep README.md (update for new architecture)
- [ ] Keep git history

## Phase 6: Documentation

### Update Documentation
- [x] Update AGENTS.md with monorepo architecture
- [x] Update todo.md with new task structure
- [ ] Update README.md with:
  - [ ] Monorepo setup instructions
  - [ ] spec-converter usage
  - [ ] New MCP tool documentation
  - [ ] pnpm workspace commands
  - [ ] Deployment instructions for both transports

### Create New Documentation
- [ ] Add CONTRIBUTING.md with development workflow
- [ ] Add examples/ directory with:
  - [ ] Example chapter queries
  - [ ] Example MCP Inspector usage
  - [ ] Example Claude Desktop config

## Phase 7: Build & Deployment

### Build System
- [ ] Verify pnpm workspace build (`pnpm build`)
- [ ] Verify individual package builds
- [ ] Test convert-spec script
- [ ] Verify dist/ outputs are executable

### Deployment
- [ ] Test stdio mode with Claude Desktop
- [ ] Test HTTP mode deployment
- [ ] Create Docker image (optional)
- [ ] Document environment variable configuration

## Phase 8: Release Preparation

### Quality Assurance
- [ ] Run full test suite
- [ ] Lint with Biome (`pnpm lint`)
- [ ] Format with Biome (`pnpm format`)
- [ ] Test with actual CityJSON Bikeshed spec
- [ ] Verify all chapters are converted correctly

### Publication
- [ ] Publish to npm (optional)
- [ ] Add to MCP server directory
- [ ] Create GitHub releases
- [ ] Add CI/CD pipeline

## Future Enhancements

### Additional Tools
- [ ] `cityjson_search_spec`: Full-text search across chapters
- [ ] `cityjson_get_schema`: Return JSON Schema for specific objects
- [ ] `cityjson_validate_example`: Validate JSON snippets

### Version Management
- [ ] Support multiple CityJSON versions (1.1, 2.0, 2.0.1)
- [ ] Add version parameter to tools
- [ ] Maintain separate spec directories per version

### Performance
- [ ] Add caching for chapter content
- [ ] Optimize markdown rendering
- [ ] Add compression for HTTP transport
