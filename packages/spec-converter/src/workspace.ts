import { existsSync } from "node:fs";
import { dirname, resolve } from "node:path";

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
