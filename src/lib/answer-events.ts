/** A passage from one of the user's documents. */
export type Source = { filename: string; page: number | null; content: string };

/** The answer is sent as one JSON event per line. `source` is a position in the sources list. */
export type AnswerEvent =
  | { type: "sources"; sources: Source[] }
  | { type: "text"; text: string }
  | { type: "citation"; source: number; quote: string }
  | { type: "error"; message: string };

export function encodeEvent(event: AnswerEvent): Uint8Array {
  return new TextEncoder().encode(`${JSON.stringify(event)}\n`);
}

/** Reads events from a response. One network chunk can hold part of a line or several lines. */
export async function* readEvents(body: ReadableStream<Uint8Array>): AsyncGenerator<AnswerEvent> {
  const reader = body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";

  while (true) {
    const { done, value } = await reader.read();
    if (done) return;

    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split("\n");
    buffer = lines.pop() ?? "";
    for (const line of lines) yield JSON.parse(line) as AnswerEvent;
  }
}
