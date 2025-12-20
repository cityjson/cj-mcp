/**
 * Zod schemas for tool inputs
 */

import { z } from "zod";

export const ReadOutlineInputSchema = z
  .object({
    include_sections: z
      .boolean()
      .default(true)
      .describe("Include section headings within each chapter"),
  })
  .strict();

export const ReadChapterInputSchema = z
  .object({
    chapter: z
      .string()
      .min(1)
      .describe(
        "Chapter identifier (e.g., 'metadata', 'city-objects', 'geometry-objects')"
      ),
  })
  .strict();

export type ReadOutlineInput = z.infer<typeof ReadOutlineInputSchema>;
export type ReadChapterInput = z.infer<typeof ReadChapterInputSchema>;
