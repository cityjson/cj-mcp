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
 * Walk up from a directory looking for the pnpm workspace root.
 * Stops at the filesystem root on every platform, including Windows drive roots
 * where path.dirname("C:\\") returns the same path again.
 */
export function findWorkspaceRoot(
  startDir: string,
  dirnameFn: (dir: string) => string = dirname,
  exists: (path: string) => boolean = existsSync,
  resolveFn: (...paths: string[]) => string = resolve,
): string {
  let current = startDir;
  while (!exists(resolveFn(current, "pnpm-workspace.yaml"))) {
    const parent = dirnameFn(current);
    if (parent === current) {
      break;
    }
    current = parent;
  }
  return current;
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
  const workspaceRoot = findWorkspaceRoot(packageDir);
  const workspaceSpecsPath = join(workspaceRoot, "specs");
  if (existsSync(workspaceSpecsPath)) {
    return workspaceSpecsPath;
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
