import { describe, expect, it } from "vitest";
import { encodeEvent, readEvents, type AnswerEvent, type Source } from "@/lib/answer-events";
import { applyEvent, emptyAnswer } from "@/lib/answer-state";

const source: Source = { filename: "a.md", page: 2, content: "Café opens at nine." };

const events: AnswerEvent[] = [
  { type: "sources", sources: [source] },
  { type: "text", text: "The café " },
  { type: "text", text: "opens at nine." },
  { type: "citation", source: 0, quote: "Café opens at nine." },
  { type: "text", text: " Bring a coat." },
  { type: "citation", source: 0, quote: "Café opens at nine." },
];

describe("readEvents", () => {
  it("rebuilds events that were split at any point, even inside a letter", async () => {
    const bytes = events.flatMap((event) => [...encodeEvent(event)]);
    const body = new ReadableStream<Uint8Array>({
      start(controller) {
        for (const byte of bytes) controller.enqueue(Uint8Array.of(byte));
        controller.close();
      },
    });

    const received: AnswerEvent[] = [];
    for await (const event of readEvents(body)) received.push(event);
    expect(received).toEqual(events);
  });
});

describe("applyEvent", () => {
  it("joins text and gives a repeated quote the same number", () => {
    const answer = events.reduce(applyEvent, emptyAnswer);
    expect(answer.segments).toEqual([
      { text: "The café opens at nine.", notes: [1] },
      { text: " Bring a coat.", notes: [1] },
    ]);
    expect(answer.notes).toEqual([{ source, quote: "Café opens at nine." }]);
  });

  it("ignores a citation for a source that does not exist", () => {
    expect(applyEvent(emptyAnswer, { type: "citation", source: 9, quote: "x" })).toEqual(emptyAnswer);
  });
});
