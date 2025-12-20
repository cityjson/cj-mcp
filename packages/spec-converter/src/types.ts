/**
 * Type definitions for spec-converter
 */

export interface Chapter {
  id: string;
  title: string;
  path: string;
  order: number;
  sections: string[];
  content?: string;
}

export interface ChapterIndex {
  version: string;
  source: string;
  generated_at: string;
  chapters: Chapter[];
}

export interface ConversionConfig {
  bikeshedPath: string;
  outputDir: string;
  intermediateHtml: string;
}

export interface ChunkResult {
  id: string;
  title: string;
  html: string;
  sections: string[];
}
