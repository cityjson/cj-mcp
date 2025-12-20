# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

This is an MCP (Model Context Protocol) server for CityJSON specifications. CityJSON is a JSON-based encoding for 3D city models, and this server enables AI assistants to query and interact with CityJSON schema specifications, documentation, and validation rules.

## Architecture

### MCP Server Structure

This project implements a Model Context Protocol server that:
- Exposes tools for querying CityJSON specifications
- Provides schema validation capabilities
- Allows lookups of CityJSON object types, attributes, and geometry types
- Serves documentation about CityJSON standards

### Key Components (To Be Developed)

- **Server Implementation**: MCP server using the official `@modelcontextprotocol/sdk` package
- **Specification Database**: CityJSON schema definitions and documentation
- **Query Tools**: MCP tools for specification lookups and validation
- **Transport Layer**: stdio or SSE transport for communication with MCP clients

## Development Commands

Since this is a new project, these commands will be established as development progresses:

```bash
# Install dependencies
npm install

# Development with watch mode
npm run dev

# Build the server
npm run build

# Run tests
npm test

# Type checking
npm run type-check

# Lint code
npm run lint
```

## CityJSON Context

CityJSON is a format for encoding 3D city models based on:
- Building on CityGML data model but using JSON instead of XML
- Supporting various city object types: Building, Bridge, Road, WaterBody, etc.
- Using compact geometry representations with vertex compression
- Providing extension mechanisms for custom attributes

### Important CityJSON Concepts

1. **City Objects**: The main semantic objects (Buildings, Roads, etc.)
2. **Geometry Objects**: Different geometry types (Solid, MultiSurface, etc.)
3. **Semantic Surfaces**: Typed surfaces within geometries (WallSurface, RoofSurface, etc.)
4. **Extensions**: Mechanism for domain-specific additions to the spec
5. **Metadata**: Dataset-level information about coordinate systems, sources, etc.

## MCP Server Design Principles

- **Tool-First Design**: Each CityJSON specification query should be a well-defined MCP tool
- **Schema-Driven**: Use JSON Schema validation for both CityJSON data and MCP responses
- **Documentation Integration**: Tools should return rich documentation alongside schema information
- **Version Awareness**: Support multiple CityJSON specification versions (1.0, 1.1, 2.0)

## Expected MCP Tools

The server should expose tools like:
- `get_object_type` - Get specification for a CityJSON object type
- `get_geometry_type` - Get geometry type specifications
- `validate_cityjson` - Validate a CityJSON document against the schema
- `list_extensions` - List available CityJSON extensions
- `search_spec` - Search within CityJSON specification documentation

## Resources

- CityJSON Specification: https://www.cityjson.org/specs/
- MCP Documentation: https://modelcontextprotocol.io/
- CityJSON GitHub: https://github.com/cityjson/specs
