"use client";

import { useState } from "react";
import { Answer } from "@/components/answer";
import { Button } from "@/components/ui/button";
import { applyEvent, emptyAnswer, type AnswerState } from "@/lib/answer-state";
import { readEvents } from "@/lib/answer-events";
import { errorMessage, request } from "@/lib/request";
import { MAX_QUESTION_LENGTH } from "@/lib/validation";

type Exchange = { id: number; question: string; answer: AnswerState };

export function Chat({ hasDocuments }: { hasDocuments: boolean }) {
  const [exchanges, setExchanges] = useState<Exchange[]>([]);
  const [question, setQuestion] = useState("");
  const [pending, setPending] = useState(false);

  function updateAnswer(id: number, change: (answer: AnswerState) => AnswerState) {
    setExchanges((all) => all.map((item) => (item.id === id ? { ...item, answer: change(item.answer) } : item)));
  }

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    const text = question.trim();
    if (!text || pending) return;

    // Newest first, so the latest answer sits right under the question box.
    const id = Date.now();
    setExchanges((all) => [{ id, question: text, answer: emptyAnswer }, ...all]);
    setQuestion("");
    setPending(true);

    try {
      const response = await request("/api/ask", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question: text }),
      });
      for await (const answerEvent of readEvents(response.body!)) {
        updateAnswer(id, (answer) => applyEvent(answer, answerEvent));
      }
    } catch (error) {
      updateAnswer(id, (answer) => ({ ...answer, error: errorMessage(error) }));
    } finally {
      updateAnswer(id, (answer) => ({ ...answer, finished: true }));
      setPending(false);
    }
  }

  return (
    <>
      <form onSubmit={handleSubmit} className="border-b border-line px-5 py-5 sm:px-10">
        <div className="mx-auto flex max-w-3xl flex-wrap items-end gap-3">
          <div className="min-w-0 flex-1 basis-60 space-y-1">
            <label htmlFor="question" className="block font-bold">
              Ask about your documents
            </label>
            <input
              id="question"
              value={question}
              onChange={(event) => setQuestion(event.target.value)}
              maxLength={MAX_QUESTION_LENGTH}
              autoComplete="off"
              disabled={!hasDocuments}
              className="control disabled:bg-surface"
            />
          </div>
          <Button type="submit" disabled={!hasDocuments || pending}>
            {pending ? "Answering…" : "Ask"}
          </Button>
        </div>
      </form>

      <div className="flex-1 px-5 py-8 sm:px-10 lg:overflow-y-auto">
        <div className="mx-auto max-w-3xl space-y-12">
          {exchanges.length === 0 && (
            <div className="space-y-3 py-6">
              <h1>{hasDocuments ? "What do you want to know?" : "Start with a document"}</h1>
              <p className="max-w-prose text-muted">
                {hasDocuments
                  ? "Answers come only from the documents you uploaded. Each one links to the passage it used."
                  : "Upload a PDF, TXT or Markdown file, then ask a question about it."}
              </p>
            </div>
          )}
          {exchanges.map((exchange) => (
            <article key={exchange.id} className="space-y-4">
              <h2 className="break-words text-muted">{exchange.question}</h2>
              <Answer id={exchange.id} answer={exchange.answer} />
            </article>
          ))}
        </div>
      </div>
    </>
  );
}
