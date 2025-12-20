# CityJSON Specification MCP Server

A Model Context Protocol (MCP) server that provides tools for querying CityJSON specifications, object types, geometry types, and schema information.

## Overview

This MCP server enables AI assistants to access and query CityJSON specifications directly. It provides structured information about CityJSON object types, geometry types, and schemas across different CityJSON versions (1.0, 1.1, 2.0).

## Features

- **Query City Object Types**: Get detailed specifications for CityJSON city objects (Building, Road, Bridge, etc.)
- **Query Geometry Types**: Get specifications for CityJSON geometry types (Solid, MultiSurface, etc.)
- **List Available Types**: List all city object types and geometry types for a specific version
- **Multi-Version Support**: Query specifications for CityJSON versions 1.0, 1.1, and 2.0
- **Schema-Driven**: Uses official CityJSON JSON Schemas from the cityjson/specs repository

## Installation

```bash
npm install
npm run build
```

## Usage

### With Claude Desktop

Add to your Claude Desktop configuration (`~/Library/Application Support/Claude/claude_desktop_config.json` on macOS):

```json
{
  "mcpServers": {
    "cityjson-spec": {
      "command": "node",
      "args": ["/path/to/cityjson-spec-mcp/dist/index.js"]
    }
  }
}
```

### With MCP Inspector

Test the server using the MCP Inspector:

```bash
npx @modelcontextprotocol/inspector node dist/index.js
```

## Available Tools

### `get_object_type`

Get the specification for a CityJSON object type.

**Parameters:**
- `objectType` (string, required): The CityJSON object type (e.g., "Building", "Road", "Bridge")
- `version` (string, optional): CityJSON version - "1.0", "1.1", or "2.0" (default: "2.0")

**Example:**
```json
{
  "objectType": "Building",
  "version": "2.0"
}
```

### `get_geometry_type`

Get the specification for a CityJSON geometry type.

**Parameters:**
- `geometryType` (string, required): The geometry type (e.g., "Solid", "MultiSurface")
- `version` (string, optional): CityJSON version (default: "2.0")

**Example:**
```json
{
  "geometryType": "Solid",
  "version": "2.0"
}
```

### `list_city_objects`

List all available CityJSON city object types for a specific version.

**Parameters:**
- `version` (string, optional): CityJSON version (default: "2.0")

### `list_geometry_types`

List all available CityJSON geometry types for a specific version.

**Parameters:**
- `version` (string, optional): CityJSON version (default: "2.0")

### `search_spec`

Search within CityJSON specification documentation (currently limited - provides suggestions).

**Parameters:**
- `query` (string, required): Search query
- `version` (string, optional): CityJSON version (default: "2.0")

## Development

```bash
# Install dependencies
npm install

# Build
npm run build

# Development mode with watch
npm run dev

# Type checking
npm run type-check
```

## Project Structure

```
cityjson-spec-mcp/
├── src/
│   ├── index.ts           # Main MCP server
│   └── schema-loader.ts   # Schema loading and parsing logic
├── schemas/
│   └── cityjson-specs/    # Git submodule with official CityJSON schemas
├── dist/                  # Compiled JavaScript output
├── package.json
├── tsconfig.json
└── README.md
```

## CityJSON

CityJSON is a JSON-based encoding for 3D city models. It's designed as an alternative to CityGML, offering:

- Compact representation using vertex compression
- Native JSON format for easy parsing
- Support for various city object types (buildings, roads, bridges, etc.)
- Multiple geometry types
- Extension mechanism for custom attributes

Learn more at [cityjson.org](https://www.cityjson.org)

## License

MIT

## Resources

- [CityJSON Official Website](https://www.cityjson.org)
- [CityJSON Specifications](https://github.com/cityjson/specs)
- [Model Context Protocol](https://modelcontextprotocol.io/)
