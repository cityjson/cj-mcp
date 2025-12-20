/**
 * Chapter index service - manages the index.json file
 */

import { readFile } from "node:fs/promises";
import { join } from "node:path";
import type { Chapter, ChapterIndex } from "../types.js";

export class ChapterIndexService {
  private index: ChapterIndex | null = null;
  private specsPath: string;

  constructor(specsPath: string) {
    this.specsPath = specsPath;
  }

  async loadIndex(): Promise<ChapterIndex> {
    if (this.index) {
      return this.index;
    }

    const indexPath = join(this.specsPath, "index.json");
    const content = await readFile(indexPath, "utf-8");
    this.index = JSON.parse(content) as ChapterIndex;
    return this.index;
  }

  async getChapterById(id: string): Promise<Chapter | undefined> {
    const index = await this.loadIndex();
    return index.chapters.find((c) => c.id === id);
  }

  async listChapterIds(): Promise<string[]> {
    const index = await this.loadIndex();
    return index.chapters.map((c) => c.id);
  }
}
