import { FormMessage } from "@/components/ui/form-message";
import type { AnswerState, Note } from "@/lib/answer-state";

export function Answer({ id, answer }: { id: number; answer: AnswerState }) {
  const isWaiting = answer.segments.length === 0 && !answer.finished;
  const noteId = (number: number) => `note-${id}-${number}`;

  return (
    <div className="space-y-6">
      {/* Read out once at the end, not after every streamed word. */}
      <div aria-live="polite" aria-busy={!answer.finished}>
        {isWaiting && <p className="text-muted">Searching your documents…</p>}
        <p className="font-serif text-xl leading-relaxed break-words whitespace-pre-wrap">
          {answer.segments.map((segment, index) => (
            <span key={index}>
              {segment.text}
              {segment.notes.map((number) => (
                <sup key={number}>
                  <a
                    href={`#${noteId(number)}`}
                    aria-label={`Source ${number}`}
                    className="mx-0.5 bg-highlight px-1.5 py-0.5 font-sans text-xs font-bold hover:bg-ink hover:text-white"
                  >
                    {number}
                  </a>
                </sup>
              ))}
            </span>
          ))}
        </p>
      </div>
      <FormMessage message={answer.error} />
      {answer.notes.length > 0 && (
        <ol aria-label="Sources" className="space-y-5 border-t border-line pt-5">
          {answer.notes.map((note, index) => (
            <li key={index} id={noteId(index + 1)} className="flex scroll-mt-6 gap-3 target:bg-surface">
              <span className="font-bold tabular-nums">{index + 1}</span>
              <div className="min-w-0 space-y-1">
                <p className="text-sm font-bold break-words">
                  {note.source.filename}
                  {note.source.page && `, page ${note.source.page}`}
                </p>
                <Passage note={note} />
              </div>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}

const CONTEXT_LENGTH = 160;

/** The quote, highlighted, with a little of the text around it. */
function Passage({ note }: { note: Note }) {
  const quote = note.quote.trim();
  const start = note.source.content.indexOf(quote);
  if (start === -1) return <mark>{quote}</mark>;

  const end = start + quote.length;
  const from = Math.max(0, start - CONTEXT_LENGTH);
  const to = Math.min(note.source.content.length, end + CONTEXT_LENGTH);

  return (
    <p className="text-sm leading-relaxed break-words whitespace-pre-line text-muted">
      {from > 0 && "…"}
      {note.source.content.slice(from, start)}
      <mark>{quote}</mark>
      {note.source.content.slice(end, to)}
      {to < note.source.content.length && "…"}
    </p>
  );
}
