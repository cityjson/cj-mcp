/**
 * Configuration management
 */

import { existsSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { DEFAULT_HTTP_PORT, SERVER_NAME, SERVER_VERSION } from "./constants.js";

export interface ServerConfig {
  name: string;
  version: string;
  specsPath: string;
  transport: "stdio" | "http";
  httpPort: number;
}

/**
 * Find specs directory by checking multiple locations:
 * 1. Environment variable CITYJSON_SPECS_PATH
 * 2. Relative to package (for npm install): <package>/specs
 * 3. Relative to workspace root (for development): <workspace>/specs
 */
function findSpecsPath(packageDir: string): string {
  // Check environment variable first
  if (process.env.CITYJSON_SPECS_PATH) {
    return process.env.CITYJSON_SPECS_PATH;
  }

  // Check relative to package (npm install case)
  // dist/index.js -> package root -> specs
  const packageRoot = dirname(packageDir);
  const packageSpecsPath = join(packageRoot, "specs");
  if (existsSync(packageSpecsPath)) {
    return packageSpecsPath;
  }

  // Check relative to workspace root (development case)
  let current = packageDir;
  while (current !== "/" && !existsSync(resolve(current, "pnpm-workspace.yaml"))) {
    current = dirname(current);
  }
  if (current !== "/") {
    const workspaceSpecsPath = join(current, "specs");
    if (existsSync(workspaceSpecsPath)) {
      return workspaceSpecsPath;
    }
  }

  // Fallback to package relative path
  return packageSpecsPath;
}

/**
 * Load configuration from environment variables
 */
export function loadConfig(): ServerConfig {
  const __dirname = dirname(fileURLToPath(import.meta.url));
  const specsPath = findSpecsPath(__dirname);
  const transport = (process.env.TRANSPORT as "stdio" | "http") || "stdio";
  const httpPort = process.env.PORT ? Number.parseInt(process.env.PORT, 10) : DEFAULT_HTTP_PORT;

  return {
    name: SERVER_NAME,
    version: SERVER_VERSION,
    specsPath,
    transport,
    httpPort,
  };
}
