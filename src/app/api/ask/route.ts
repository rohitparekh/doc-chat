import { encodeEvent } from "@/lib/answer-events";
import { questionSchema } from "@/lib/validation";
import { streamAnswer } from "@/server/answer";
import { db } from "@/server/db";
import { UserFacingError } from "@/server/errors";
import { handle } from "@/server/handle";
import { recordRequest } from "@/server/rate-limit";
import { searchPassages } from "@/server/search";

export function POST(request: Request) {
  return handle(async (userId) => {
    const input = questionSchema.safeParse(await request.json().catch(() => null));
    if (!input.success) {
      throw new UserFacingError(input.error.issues[0]?.message ?? "Type a question first.", 400);
    }
    const { question } = input.data;

    const startedAt = Date.now();
    const logId = await recordRequest(userId, "QUESTION");
    const sources = await searchPassages(userId, question);

    const body = new ReadableStream<Uint8Array>({
      async start(controller) {
        try {
          controller.enqueue(encodeEvent({ type: "sources", sources }));

          const answer = streamAnswer(question, sources);
          let next = await answer.next();
          while (!next.done) {
            controller.enqueue(encodeEvent(next.value));
            next = await answer.next();
          }
          await db.requestLog.update({
            where: { id: logId },
            data: { latencyMs: Date.now() - startedAt, ...next.value },
          });
        } catch (error) {
          // The response has already started, so the error is sent as an event.
          console.error(error);
          controller.enqueue(encodeEvent({ type: "error", message: "The answer could not be finished. Try again." }));
        }
        controller.close();
      },
    });

    return new Response(body, {
      headers: { "Content-Type": "application/x-ndjson; charset=utf-8", "Cache-Control": "no-store" },
    });
  });
}
