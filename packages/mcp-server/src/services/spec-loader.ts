/**
 * Spec loader service - loads chapter Markdown files
 */

import { readFile } from "node:fs/promises";
import { join } from "node:path";

export class SpecLoader {
  private cache: Map<string, string> = new Map();
  private specsPath: string;

  constructor(specsPath: string) {
    this.specsPath = specsPath;
  }

  async loadChapter(chapterId: string): Promise<string> {
    // Check cache first
    const cached = this.cache.get(chapterId);
    if (cached) {
      return cached;
    }

    // Read from file
    const chapterPath = join(this.specsPath, "chapters", `${chapterId}.md`);
    const content = await readFile(chapterPath, "utf-8");

    // Cache and return
    this.cache.set(chapterId, content);
    return content;
  }
}
