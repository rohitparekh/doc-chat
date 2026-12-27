import type { AnswerEvent, Source } from "@/lib/answer-events";

/** A piece of the answer and the numbers of the notes that support it. */
export type Segment = { text: string; notes: number[] };

/** A quote from a source. Notes are numbered from 1 in the order they appear. */
export type Note = { source: Source; quote: string };

export type AnswerState = {
  segments: Segment[];
  notes: Note[];
  sources: Source[];
  error?: string;
  finished: boolean;
};

export const emptyAnswer: AnswerState = { segments: [], notes: [], sources: [], finished: false };

/** Adds one streamed event to the answer. */
export function applyEvent(answer: AnswerState, event: AnswerEvent): AnswerState {
  switch (event.type) {
    case "sources":
      return { ...answer, sources: event.sources };
    case "text":
      return { ...answer, segments: addText(answer.segments, event.text) };
    case "citation":
      return addCitation(answer, event.source, event.quote);
    case "error":
      return { ...answer, error: event.message };
  }
}

/** Text joins the last segment until that segment has a note, which closes it. */
function addText(segments: Segment[], text: string): Segment[] {
  const last = segments.at(-1);
  if (!last || last.notes.length > 0) return [...segments, { text, notes: [] }];
  return [...segments.slice(0, -1), { ...last, text: last.text + text }];
}

function addCitation(answer: AnswerState, sourceIndex: number, quote: string): AnswerState {
  const source = answer.sources[sourceIndex];
  if (!source) return answer;

  // The same quote keeps the same number.
  const existing = answer.notes.findIndex((note) => note.source === source && note.quote === quote);
  const notes = existing === -1 ? [...answer.notes, { source, quote }] : answer.notes;
  const number = existing === -1 ? notes.length : existing + 1;

  const last = answer.segments.at(-1) ?? { text: "", notes: [] };
  if (last.notes.includes(number)) return answer;
  return {
    ...answer,
    notes,
    segments: [...answer.segments.slice(0, -1), { ...last, notes: [...last.notes, number] }],
  };
}
