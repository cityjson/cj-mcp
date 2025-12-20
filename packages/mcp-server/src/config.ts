/**
 * Configuration management
 */

import { existsSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { SERVER_NAME, SERVER_VERSION, DEFAULT_HTTP_PORT } from "./constants.js";

export interface ServerConfig {
  name: string;
  version: string;
  specsPath: string;
  transport: "stdio" | "http";
  httpPort: number;
}

/**
 * Find project root by looking for pnpm-workspace.yaml
 */
function findProjectRoot(startDir: string): string {
  let current = startDir;
  while (
    current !== "/" &&
    !existsSync(resolve(current, "pnpm-workspace.yaml"))
  ) {
    current = dirname(current);
  }
  return current;
}

/**
 * Load configuration from environment variables
 */
export function loadConfig(): ServerConfig {
  const __dirname = dirname(fileURLToPath(import.meta.url));
  const projectRoot = findProjectRoot(__dirname);

  const specsPath =
    process.env["CITYJSON_SPECS_PATH"] || resolve(projectRoot, "specs");
  const transport = (process.env["TRANSPORT"] as "stdio" | "http") || "stdio";
  const httpPort = process.env["PORT"]
    ? parseInt(process.env["PORT"], 10)
    : DEFAULT_HTTP_PORT;

  return {
    name: SERVER_NAME,
    version: SERVER_VERSION,
    specsPath,
    transport,
    httpPort,
  };
}
