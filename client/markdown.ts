import type { Highlight } from "../shared/highlights";

const quote = (text: string) =>
  text
    .split("\n")
    .map((line) => `> ${line}`)
    .join("\n");

export function toQuote(text: string): string {
  return `${quote(text)}\n\n`;
}

export function toMarkdown(items: Highlight[], noteLabel: string): string {
  return items
    .map((i) => {
      const source = [i.workspaceName, i.agentTitle, i.createdAt.slice(0, 10)].filter(Boolean).join(" · ");
      return [quote(i.text), i.note ? `\n${noteLabel}: ${i.note}` : "", `\n— ${source}`].join("\n").replace(/\n{3,}/g, "\n\n");
    })
    .join("\n\n---\n\n");
}
