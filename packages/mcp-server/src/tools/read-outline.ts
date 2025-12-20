/**
 * Implementation of cityjson_read_spec_outline tool
 */

import type { ReadOutlineInput } from "../schemas/tool-schemas.js";
import type { ChapterIndexService } from "../services/chapter-index.js";
import type { ToolResult } from "../types.js";

export async function handleReadOutline(
  params: ReadOutlineInput,
  indexService: ChapterIndexService,
): Promise<ToolResult> {
  try {
    const index = await indexService.loadIndex();

    const result = {
      version: index.version,
      total_chapters: index.chapters.length,
      chapters: params.include_sections
        ? index.chapters
        : index.chapters.map((c) => ({
            id: c.id,
            title: c.title,
            order: c.order,
          })),
    };

    return {
      content: [{ type: "text", text: JSON.stringify(result, null, 2) }],
    };
  } catch (error) {
    return {
      isError: true,
      content: [
        {
          type: "text",
          text: `Error loading specification index: ${
            error instanceof Error ? error.message : "Unknown error"
          }`,
        },
      ],
    };
  }
}
