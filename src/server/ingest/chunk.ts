import type { Page } from "@/server/ingest/extract";

export type Chunk = { page: number | null; content: string };

export const CHUNK_SIZE = 500;
export const CHUNK_OVERLAP = 80;

/** Splits pages into passages. A passage never crosses a page, so its page number is exact. */
export function chunkPages(pages: Page[]): Chunk[] {
  return pages.flatMap((page) => chunkText(page.text).map((content) => ({ page: page.number, content })));
}

function chunkText(source: string): string[] {
  const text = source.replace(/\r\n/g, "\n").replaceAll("\0", "").trim();
  const chunks: string[] = [];
  let start = 0;

  while (start < text.length) {
    const end = findEnd(text, start);
    chunks.push(text.slice(start, end).trim());
    if (end === text.length) break;
    // Neighbouring passages overlap, so a sentence on the border is not lost.
    start = end - CHUNK_OVERLAP;
  }
  return chunks.filter(Boolean);
}

/** Prefers to stop after a paragraph, then a sentence, then a word. */
function findEnd(text: string, start: number): number {
  const limit = start + CHUNK_SIZE;
  if (limit >= text.length) return text.length;

  const earliest = start + CHUNK_SIZE / 2;
  for (const separator of ["\n\n", ". ", " "]) {
    const position = text.lastIndexOf(separator, limit - separator.length);
    if (position > earliest) return position + separator.length;
  }
  return limit;
}
