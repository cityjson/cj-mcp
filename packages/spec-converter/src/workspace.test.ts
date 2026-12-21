import { describe, expect, test } from "bun:test";
import { win32 } from "node:path";
import { findWorkspaceRoot } from "./workspace.js";

describe("findWorkspaceRoot", () => {
  test("stops at a Windows drive root when no workspace marker exists", () => {
    const visited: string[] = [];
    const root = findWorkspaceRoot(
      "C:\\work\\cj-mcp\\packages\\spec-converter",
      (dir) => win32.dirname(dir),
      (path) => {
        visited.push(path);
        return false;
      },
      (...parts) => win32.resolve(...parts),
    );

    expect(root).toBe("C:\\");
    expect(visited.length).toBeLessThan(20);
    expect(visited.at(-1)).toBe("C:\\pnpm-workspace.yaml");
  });

  test("returns the directory containing the workspace marker", () => {
    const root = findWorkspaceRoot(
      "C:\\work\\cj-mcp\\packages\\spec-converter",
      (dir) => win32.dirname(dir),
      (path) => path === "C:\\work\\cj-mcp\\pnpm-workspace.yaml",
      (...parts) => win32.resolve(...parts),
    );

    expect(root).toBe("C:\\work\\cj-mcp");
  });
});
