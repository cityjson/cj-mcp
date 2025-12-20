/**
 * Main conversion orchestration
 */

import { readFile, writeFile, mkdir } from "node:fs/promises";
import { join, dirname } from "node:path";
import { chunkHtml } from "./html-chunker.js";
import { createTurndownService, convertHtmlToMarkdown } from "./markdown.js";
import type { Chapter, ChapterIndex, ConversionConfig } from "./types.js";

/**
 * Read HTML file and convert to chapter Markdown files
 */
export async function convert(config: ConversionConfig): Promise<ChapterIndex> {
  const turndown = createTurndownService();

  // Read intermediate HTML
  console.log(`Reading HTML from: ${config.intermediateHtml}`);
  const html = await readFile(config.intermediateHtml, "utf-8");

  // Chunk HTML into chapters
  console.log("Chunking HTML into chapters...");
  const chunks = chunkHtml(html);
  console.log(`Found ${chunks.length} chapters`);

  // Ensure output directories exist
  const chaptersDir = join(config.outputDir, "chapters");
  await mkdir(chaptersDir, { recursive: true });

  // Convert each chunk to Markdown
  const chapters: Chapter[] = [];

  for (let i = 0; i < chunks.length; i++) {
    const chunk = chunks[i];
    if (!chunk) continue;

    const markdown = convertHtmlToMarkdown(turndown, chunk.html);
    const relativePath = `chapters/${chunk.id}.md`;
    const absolutePath = join(config.outputDir, relativePath);

    // Write chapter file
    await writeFile(absolutePath, markdown, "utf-8");
    console.log(`  Written: ${relativePath}`);

    chapters.push({
      id: chunk.id,
      title: chunk.title,
      path: relativePath,
      order: i + 1,
      sections: chunk.sections,
    });
  }

  // Create index
  const index: ChapterIndex = {
    version: "2.0.1",
    source: "https://www.cityjson.org/specs/2.0.1/",
    generated_at: new Date().toISOString(),
    chapters,
  };

  // Write index file
  const indexPath = join(config.outputDir, "index.json");
  await writeFile(indexPath, JSON.stringify(index, null, 2), "utf-8");
  console.log(`Written: index.json`);

  return index;
}
