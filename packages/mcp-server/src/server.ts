/**
 * MCP Server initialization and tool registration
 */

import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import type { ServerConfig } from "./config.js";
import { ChapterIndexService } from "./services/chapter-index.js";
import { SpecLoader } from "./services/spec-loader.js";
import {
  ReadOutlineInputSchema,
  ReadChapterInputSchema,
} from "./schemas/tool-schemas.js";
import { handleReadOutline, handleReadChapter } from "./tools/index.js";

export function createServer(config: ServerConfig): McpServer {
  const server = new McpServer(
    { name: config.name, version: config.version },
    { capabilities: { tools: {} } }
  );

  const indexService = new ChapterIndexService(config.specsPath);
  const specLoader = new SpecLoader(config.specsPath);

  // Register cityjson_read_spec_outline
  server.tool(
    "cityjson_read_spec_outline",
    "Returns the table of contents for the CityJSON specification, including all chapters and their sections",
    ReadOutlineInputSchema.shape,
    async (params) => handleReadOutline(params, indexService)
  );

  // Register cityjson_read_spec_chapter
  server.tool(
    "cityjson_read_spec_chapter",
    "Returns the full specification content for a specific chapter in Markdown format",
    ReadChapterInputSchema.shape,
    async (params) => handleReadChapter(params, specLoader, indexService)
  );

  return server;
}
