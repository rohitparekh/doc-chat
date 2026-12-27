import type { Source } from "@/lib/answer-events";
import { db } from "@/server/db";
import { embed, toVectorText } from "@/server/embeddings";

export const MAX_PASSAGES = 5;

// Passages less similar than this are unrelated to the question.
// Run `npm run eval` after changing it.
const MIN_SIMILARITY = 0.2;

/** Finds the passages closest in meaning to the question, best first. */
export async function searchPassages(userId: string, question: string): Promise<Source[]> {
  const [vector] = await embed([question], "query");
  const query = toVectorText(vector!);

  // <=> is pgvector's cosine distance: 0 means the same direction.
  return db.$queryRaw<Source[]>`
    SELECT d."filename", c."page", c."content"
    FROM "Chunk" c
    JOIN "Document" d ON d."id" = c."documentId"
    WHERE d."userId" = ${userId}
      AND 1 - (c."embedding" <=> ${query}::vector) >= ${MIN_SIMILARITY}
    ORDER BY c."embedding" <=> ${query}::vector
    LIMIT ${MAX_PASSAGES}`;
}
