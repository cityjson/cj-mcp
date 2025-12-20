#!/usr/bin/env node

import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";
import { SchemaLoader } from "./schema-loader.js";

/**
 * CityJSON Specification MCP Server
 *
 * Provides tools for querying CityJSON specifications, object types,
 * geometry types, and validating CityJSON documents.
 */
class CityJSONSpecServer {
  private server: McpServer;
  private schemaLoader: SchemaLoader;

  constructor() {
    this.server = new McpServer(
      {
        name: "cityjson-spec-mcp",
        version: "0.1.0",
      },
      {
        capabilities: {
          tools: {},
        },
      }
    );

    this.schemaLoader = new SchemaLoader();
    this.registerTools();
  }

  private registerTools(): void {
    // Tool: get_object_type
    this.server.registerTool(
      "get_object_type",
      {
        description:
          "Get the specification for a CityJSON object type (e.g., Building, Road, Bridge, WaterBody)",
        inputSchema: z.object({
          objectType: z
            .string()
            .describe(
              "The CityJSON object type to query (e.g., 'Building', 'Road', 'Bridge')"
            ),
          version: z
            .enum(["1.0", "1.1", "2.0"])
            .default("2.0")
            .describe("CityJSON version (default: '2.0')"),
        }),
      },
      async ({ objectType, version }) => {
        try {
          const info = this.schemaLoader.formatObjectTypeInfo(
            objectType,
            version
          );
          return {
            content: [
              {
                type: "text",
                text: info,
              },
            ],
          };
        } catch (error) {
          const errorMessage =
            error instanceof Error ? error.message : String(error);
          return {
            content: [
              {
                type: "text",
                text: `Error: ${errorMessage}`,
              },
            ],
            isError: true,
          };
        }
      }
    );

    // Tool: get_geometry_type
    this.server.registerTool(
      "get_geometry_type",
      {
        description:
          "Get the specification for a CityJSON geometry type (e.g., Solid, MultiSurface, CompositeSurface)",
        inputSchema: z.object({
          geometryType: z
            .string()
            .describe(
              "The geometry type to query (e.g., 'Solid', 'MultiSurface')"
            ),
          version: z
            .enum(["1.0", "1.1", "2.0"])
            .default("2.0")
            .describe("CityJSON version (default: '2.0')"),
        }),
      },
      async ({ geometryType, version }) => {
        try {
          const info = this.schemaLoader.formatGeometryTypeInfo(
            geometryType,
            version
          );
          return {
            content: [
              {
                type: "text",
                text: info,
              },
            ],
          };
        } catch (error) {
          const errorMessage =
            error instanceof Error ? error.message : String(error);
          return {
            content: [
              {
                type: "text",
                text: `Error: ${errorMessage}`,
              },
            ],
            isError: true,
          };
        }
      }
    );

    // Tool: list_city_objects
    this.server.registerTool(
      "list_city_objects",
      {
        description:
          "List all available CityJSON city object types for a specific version",
        inputSchema: z.object({
          version: z
            .enum(["1.0", "1.1", "2.0"])
            .default("2.0")
            .describe("CityJSON version (default: '2.0')"),
        }),
      },
      async ({ version }) => {
        try {
          const types = this.schemaLoader.getCityObjectTypes(version);
          let output = `# CityJSON City Object Types (v${version})\n\n`;
          output += `Total: ${types.length} object types\n\n`;
          output += types.map((t) => `- ${t}`).join("\n");

          return {
            content: [
              {
                type: "text",
                text: output,
              },
            ],
          };
        } catch (error) {
          const errorMessage =
            error instanceof Error ? error.message : String(error);
          return {
            content: [
              {
                type: "text",
                text: `Error: ${errorMessage}`,
              },
            ],
            isError: true,
          };
        }
      }
    );

    // Tool: list_geometry_types
    this.server.registerTool(
      "list_geometry_types",
      {
        description:
          "List all available CityJSON geometry types for a specific version",
        inputSchema: z.object({
          version: z
            .enum(["1.0", "1.1", "2.0"])
            .default("2.0")
            .describe("CityJSON version (default: '2.0')"),
        }),
      },
      async ({ version }) => {
        try {
          const types = this.schemaLoader.getGeometryTypes(version);
          let output = `# CityJSON Geometry Types (v${version})\n\n`;
          output += `Total: ${types.length} geometry types\n\n`;
          output += types.map((t) => `- ${t}`).join("\n");

          return {
            content: [
              {
                type: "text",
                text: output,
              },
            ],
          };
        } catch (error) {
          const errorMessage =
            error instanceof Error ? error.message : String(error);
          return {
            content: [
              {
                type: "text",
                text: `Error: ${errorMessage}`,
              },
            ],
            isError: true,
          };
        }
      }
    );

    // Tool: search_spec (placeholder for future implementation)
    this.server.registerTool(
      "search_spec",
      {
        description:
          "Search within CityJSON specification documentation for specific terms or concepts",
        inputSchema: z.object({
          query: z
            .string()
            .describe(
              "Search query (e.g., 'semantic surfaces', 'extensions', 'metadata')"
            ),
          version: z
            .enum(["1.0", "1.1", "2.0"])
            .default("2.0")
            .describe("CityJSON version (default: '2.0')"),
        }),
      },
      async ({ query, version }) => {
        // TODO: Implement full-text search across schemas and documentation
        return {
          content: [
            {
              type: "text",
              text: `Specification search for "${query}" (v${version}) is not yet fully implemented.\n\nSuggested alternatives:\n- Use list_city_objects to see all available object types\n- Use get_object_type to get detailed information about a specific type\n- Use list_geometry_types to see all geometry types`,
            },
          ],
        };
      }
    );
  }

  async run(): Promise<void> {
    const transport = new StdioServerTransport();
    await this.server.connect(transport);
    console.error("CityJSON Specification MCP Server running on stdio");
  }
}

// Start the server
const server = new CityJSONSpecServer();
server.run().catch((error) => {
  console.error("Server error:", error);
  process.exit(1);
});
