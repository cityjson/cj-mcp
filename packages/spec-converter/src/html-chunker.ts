/**
 * HTML chunking - extract chapters from Bikeshed HTML output
 */

import { JSDOM } from "jsdom";
import type { ChunkResult } from "./types.js";

/**
 * Slugify a string for use as a chapter ID
 */
function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

/**
 * Extract section headings from a chapter element
 */
function extractSections(element: Element): string[] {
  const sections: string[] = [];
  const headings = element.querySelectorAll("h3, h4");

  for (const heading of headings) {
    const text = heading.textContent?.trim();
    if (text) {
      sections.push(slugify(text));
    }
  }

  return sections;
}

/**
 * Parse HTML and extract chapters by <section> elements or <h2> headings
 */

// biome-ignore lint/complexity/noExcessiveCognitiveComplexity: <explanation>
export function chunkHtml(html: string): ChunkResult[] {
  const dom = new JSDOM(html);
  const document = dom.window.document;
  const chunks: ChunkResult[] = [];

  // Try to find sections first
  const sections = document.querySelectorAll("body > section, main > section, .body > section");

  if (sections.length > 0) {
    // Use section elements
    let order = 0;
    for (const section of sections) {
      const heading = section.querySelector("h2");
      if (!heading) continue;

      const title = heading.textContent?.trim() ?? "";
      if (!title) continue;

      // Skip certain sections
      if (title.match(/^(abstract|status|table of contents)$/i)) continue;

      order++;
      const id = section.id || slugify(title);
      const sectionList = extractSections(section);

      chunks.push({
        id,
        title,
        html: section.innerHTML,
        sections: sectionList,
      });
    }
  } else {
    // Fall back to splitting by h2 headings
    const h2Elements = document.querySelectorAll("h2");
    let order = 0;

    for (let i = 0; i < h2Elements.length; i++) {
      const h2 = h2Elements[i];
      if (!h2) continue;

      const title = h2.textContent?.trim() ?? "";
      if (!title) continue;

      // Skip certain headings
      if (title.match(/^(abstract|status|table of contents)$/i)) continue;

      order++;
      const id = h2.id || slugify(title);

      // Collect content until next h2
      let contentHtml = h2.outerHTML;
      let sibling = h2.nextElementSibling;

      while (sibling && sibling.tagName !== "H2") {
        contentHtml += sibling.outerHTML;
        sibling = sibling.nextElementSibling;
      }

      // Create a temporary element to extract sections
      const tempDiv = document.createElement("div");
      tempDiv.innerHTML = contentHtml;
      const sectionList = extractSections(tempDiv);

      chunks.push({
        id,
        title,
        html: contentHtml,
        sections: sectionList,
      });
    }
  }

  return chunks;
}
