# CityJSON Specification MCP Server - Refactoring Handout

**Status:** Restructuring required to match design document
**References:** [design_doc.md](design_doc.md) (full specs), [AGENTS.md](AGENTS.md) (architecture)

---

## Summary

| Aspect             | Current                      | Desired                         |
| ------------------ | ---------------------------- | ------------------------------- |
| **Architecture**   | Single npm package           | pnpm workspace monorepo         |
| **Data Source**    | JSON Schemas                 | Bikeshed specification document |
| **Conversion**     | None (schemas used directly) | Bikeshed → HTML → Markdown      |
| **Tools**          | Schema queries (5 tools)     | Chapter queries (2 tools)       |
| **Build**          | TypeScript → npm build       | Vite build for each package     |
| **Linting**        | None                         | Biome (linter + formatter)      |
| **Submodule Path** | `schemas/cityjson-specs`     | `vendor/cityjson-specs`         |
| **Transport**      | stdio only                   | stdio + HTTP                    |

---

## Current vs Desired Structure

```
Current:                              Desired:
cityjson-spec-mcp/                    cityjson-spec-mcp/
├── src/                              ├── pnpm-workspace.yaml
│   ├── index.ts (schema-based)       ├── biome.json
│   └── schema-loader.ts              ├── tsconfig.base.json
├── schemas/                          ├── vendor/
│   └── cityjson-specs/               │   └── cityjson-specs/
└── package.json                      ├── packages/
                                      │   ├── spec-converter/
                                      │   └── mcp-server/
                                      └── specs/
                                          ├── index.json
                                          └── chapters/
```

---

## Migration Checklist

### Phase 1: Infrastructure

- [ ] Install pnpm: `npm install -g pnpm`
- [ ] Create `pnpm-workspace.yaml`, `biome.json`, `tsconfig.base.json`
- [ ] Move submodule: `git mv schemas/cityjson-specs vendor/cityjson-specs`
- [ ] Update `.gitignore` for `specs/intermediate.html`

### Phase 2: spec-converter Package

- [ ] Create `packages/spec-converter/` with `package.json`, `tsconfig.json`, `vite.config.ts`
- [ ] Implement modules: `types.ts`, `markdown.ts`, `html-chunker.ts`, `convert.ts`, `index.ts`
- [ ] Test Bikeshed execution (requires `uv` installed)

### Phase 3: mcp-server Package

- [ ] Create `packages/mcp-server/` structure
- [ ] Implement: `config.ts`, `services/`, `tools/`, `schemas/`, `server.ts`, `index.ts`
- [ ] Support both stdio and HTTP transports

### Phase 4: Integration & Testing

- [ ] Run `pnpm install` and `pnpm build`
- [ ] Run `pnpm convert-spec` to generate markdown
- [ ] Test with MCP Inspector: `npx @modelcontextprotocol/inspector pnpm start:stdio`

### Phase 5: Cleanup

- [ ] Delete old files: `src/index.ts`, `src/schema-loader.ts`
- [ ] Update README.md

---

## MCP Tools (Desired)

| Tool                         | Purpose                                      |
| ---------------------------- | -------------------------------------------- |
| `cityjson_read_spec_outline` | Get table of contents with chapters/sections |
| `cityjson_read_spec_chapter` | Get specific chapter content by ID           |

---

## Questions to Resolve

1. **Bikeshed File Location**: Verify `vendor/cityjson-specs/cityjson.bs` exists
2. **Chapter ID Generation**: Slugify headings vs use `<section id>` attributes?
3. **HTTP Transport**: Needed for initial release or defer?

---

## Dependencies

**System:** Node.js ≥18, pnpm, `uv` (for Bikeshed)

**New npm packages:** `@biomejs/biome`, `turndown`, `jsdom`, `express`, `vite`

---

_For detailed implementation, see [design_doc.md](design_doc.md)_
