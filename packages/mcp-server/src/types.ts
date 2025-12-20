/**
 * Type definitions for mcp-server
 */

export interface Chapter {
  id: string;
  title: string;
  path: string;
  order: number;
  sections: string[];
}

export interface ChapterIndex {
  version: string;
  source: string;
  generated_at: string;
  chapters: Chapter[];
}

export interface ToolResult {
  content: Array<{ type: "text"; text: string }>;
  isError?: boolean;
}
