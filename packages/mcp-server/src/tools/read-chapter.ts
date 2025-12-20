/**
 * Implementation of cityjson_read_spec_chapter tool
 */

import type { ReadChapterInput } from "../schemas/tool-schemas.js";
import type { ChapterIndexService } from "../services/chapter-index.js";
import type { SpecLoader } from "../services/spec-loader.js";
import type { ToolResult } from "../types.js";

export async function handleReadChapter(
  params: ReadChapterInput,
  specLoader: SpecLoader,
  indexService: ChapterIndexService,
): Promise<ToolResult> {
  try {
    const content = await specLoader.loadChapter(params.chapter);

    return {
      content: [{ type: "text", text: content }],
    };
  } catch (error) {
    // If chapter not found, provide helpful error with valid chapters
    const validChapters = await indexService.listChapterIds();

    return {
      isError: true,
      content: [
        {
          type: "text",
          text: `Chapter '${
            params.chapter
          }' not found. Valid chapters: ${validChapters.join(", ")}`,
        },
      ],
    };
  }
}
