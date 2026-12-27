import { describe, expect, it } from "vitest";
import { CHUNK_SIZE, chunkPages } from "@/server/ingest/chunk";

const sentence = "The reading room opens at nine. ";

describe("chunkPages", () => {
  it("keeps short text in one piece", () => {
    expect(chunkPages([{ number: null, text: "  Hello there.  " }])).toEqual([
      { page: null, content: "Hello there." },
    ]);
  });

  it("splits long text at sentences, with some overlap", () => {
    const chunks = chunkPages([{ number: null, text: sentence.repeat(100) }]);

    expect(chunks.length).toBeGreaterThan(1);
    for (const { content } of chunks) {
      expect(content.length).toBeLessThanOrEqual(CHUNK_SIZE);
      expect(content.endsWith("nine.")).toBe(true);
    }
    expect(chunks[1]!.content.slice(0, 40)).toSatisfy((start: string) => chunks[0]!.content.includes(start));
  });

  it("finishes when the text has no spaces", () => {
    const chunks = chunkPages([{ number: null, text: "x".repeat(5000) }]);
    expect(chunks.every(({ content }) => content.length <= CHUNK_SIZE)).toBe(true);
  });

  it("keeps the page number and skips empty pages", () => {
    const chunks = chunkPages([
      { number: 1, text: "First" },
      { number: 2, text: " " },
      { number: 3, text: "Third" },
    ]);
    expect(chunks).toEqual([
      { page: 1, content: "First" },
      { page: 3, content: "Third" },
    ]);
  });
});
