/**
 * Turndown wrapper with custom rules for Bikeshed elements
 */

import TurndownService from "turndown";

export function createTurndownService(): TurndownService {
  const turndown = new TurndownService({
    headingStyle: "atx",
    codeBlockStyle: "fenced",
  });

  // Custom rule for Bikeshed notes
  turndown.addRule("bikeshedNote", {
    filter: (node) => {
      return (
        node.nodeName === "DIV" &&
        (node.classList?.contains("note") ||
          node.classList?.contains("advisement"))
      );
    },
    replacement: (content) => `> **Note:** ${content.trim()}\n\n`,
  });

  // Custom rule for Bikeshed examples
  turndown.addRule("bikeshedExample", {
    filter: (node) => {
      return node.nodeName === "DIV" && node.classList?.contains("example");
    },
    replacement: (content) =>
      `> **Example:**\n>\n> ${content.trim().replace(/\n/g, "\n> ")}\n\n`,
  });

  // Custom rule for definition lists
  turndown.addRule("definitionList", {
    filter: "dl",
    replacement: (content, node) => {
      const element = node as Element;
      let result = "\n";
      const children = Array.from(element.children);

      for (const child of children) {
        if (child.tagName === "DT") {
          result += `**${child.textContent?.trim() ?? ""}**\n`;
        } else if (child.tagName === "DD") {
          result += `: ${turndown.turndown(child.innerHTML).trim()}\n\n`;
        }
      }

      return result;
    },
  });

  // Custom rule for code blocks with language
  turndown.addRule("codeBlockWithLang", {
    filter: (node) => {
      return (
        node.nodeName === "PRE" &&
        node.firstChild !== null &&
        node.firstChild.nodeName === "CODE"
      );
    },
    replacement: (_content, node) => {
      const codeElement = node.firstChild as Element;
      const className = codeElement.className || "";
      const langMatch = className.match(/language-(\w+)/);
      const lang = langMatch ? langMatch[1] : "";
      const code = codeElement.textContent ?? "";
      return `\n\`\`\`${lang}\n${code.trim()}\n\`\`\`\n\n`;
    },
  });

  return turndown;
}

export function convertHtmlToMarkdown(
  turndown: TurndownService,
  html: string
): string {
  return turndown.turndown(html);
}
