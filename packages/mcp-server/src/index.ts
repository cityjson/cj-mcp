#!/usr/bin/env node
/**
 * Entry point for MCP server
 * Supports both stdio and HTTP transports
 */

import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { loadConfig } from "./config.js";
import { createServer } from "./server.js";

async function main(): Promise<void> {
  const config = loadConfig();
  const server = createServer(config);

  if (config.transport === "stdio") {
    const transport = new StdioServerTransport();
    await server.connect(transport);
    console.error("CityJSON Spec MCP Server running on stdio");
    console.error(`Specs path: ${config.specsPath}`);
  } else {
    // HTTP transport - dynamically import to avoid loading express in stdio mode
    const express = await import("express");
    const { StreamableHTTPServerTransport } = await import(
      "@modelcontextprotocol/sdk/server/streamableHttp.js"
    );

    const app = express.default();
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

    // Health check endpoint for Cloud Run
    app.get("/", (_req, res) => {
      res.status(200).json({ status: "ok", service: "cityjson-spec-mcp" });
    });

    app.get("/health", (_req, res) => {
      res.status(200).json({ status: "ok" });
    });

    app.listen(config.httpPort, () => {
      console.error(`CityJSON Spec MCP Server running on http://localhost:${config.httpPort}`);
      console.error(`Specs path: ${config.specsPath}`);
    });
  }
}

main().catch((error) => {
  console.error("Failed to start server:", error);
  process.exit(1);
});
