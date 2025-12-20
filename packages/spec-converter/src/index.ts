#!/usr/bin/env node
/**
 * CLI entry point for spec-converter
 * Runs Bikeshed to generate HTML, then converts to Markdown chapters
 */

import { execSync } from "node:child_process";
import { existsSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { convert } from "./convert.js";
import type { ConversionConfig } from "./types.js";

const __dirname = dirname(fileURLToPath(import.meta.url));

// Resolve paths relative to project root (two levels up from dist)
function getProjectRoot(): string {
  // When running from dist/, go up to packages/spec-converter, then to project root
  let current = __dirname;
  while (
    current !== "/" &&
    !existsSync(resolve(current, "pnpm-workspace.yaml"))
  ) {
    current = dirname(current);
  }
  return current;
}

async function main(): Promise<void> {
  const projectRoot = getProjectRoot();
  console.log(`Project root: ${projectRoot}`);

  const config: ConversionConfig = {
    bikeshedPath: resolve(projectRoot, "vendor/cityjson-specs/specs/specs.bs"),
    outputDir: resolve(projectRoot, "specs"),
    intermediateHtml: resolve(projectRoot, "specs/intermediate.html"),
  };

  // Check if Bikeshed source exists
  if (!existsSync(config.bikeshedPath)) {
    console.error(`Error: Bikeshed file not found at ${config.bikeshedPath}`);
    console.error("Make sure the git submodule is initialized:");
    console.error("  git submodule update --init --recursive");
    process.exit(1);
  }

  // Run Bikeshed to generate HTML
  console.log("Running Bikeshed...");
  try {
    execSync(
      `uvx --python 3.12 bikeshed --die-on=nothing spec "${config.bikeshedPath}" "${config.intermediateHtml}"`,
      {
        stdio: "inherit",
        cwd: projectRoot,
      }
    );
  } catch (error) {
    console.error("Failed to run Bikeshed. Make sure 'uv' is installed:");
    console.error("  curl -LsSf https://astral.sh/uv/install.sh | sh");
    process.exit(1);
  }

  // Convert HTML to Markdown chapters
  console.log("\nConverting HTML to Markdown...");
  const index = await convert(config);

  console.log(`\nConversion complete!`);
  console.log(
    `Generated ${index.chapters.length} chapters in ${config.outputDir}`
  );
}

main().catch((error) => {
  console.error("Conversion failed:", error);
  process.exit(1);
});
