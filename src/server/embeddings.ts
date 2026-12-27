import { z } from "zod";
import { EMBEDDING_MODEL } from "@/server/ai-config";
import { UserFacingError } from "@/server/errors";

const BATCH_SIZE = 100;

const responseSchema = z.object({
  data: z.array(z.object({ index: z.number(), embedding: z.array(z.number()).length(EMBEDDING_MODEL.dimensions) })),
});

/** Turns texts into vectors, in the same order. */
export async function embed(texts: string[], inputType: "document" | "query"): Promise<number[][]> {
  const vectors: number[][] = [];
  for (let start = 0; start < texts.length; start += BATCH_SIZE) {
    vectors.push(...(await embedBatch(texts.slice(start, start + BATCH_SIZE), inputType)));
  }
  return vectors;
}

async function embedBatch(input: string[], inputType: "document" | "query"): Promise<number[][]> {
  const response = await fetch("https://api.voyageai.com/v1/embeddings", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${process.env.VOYAGE_API_KEY}`,
    },
    body: JSON.stringify({
      input,
      model: EMBEDDING_MODEL.id,
      input_type: inputType,
      output_dimension: EMBEDDING_MODEL.dimensions,
    }),
    signal: AbortSignal.timeout(30_000),
  });

  if (!response.ok) {
    console.error("Embedding request failed", response.status, await response.text());
    throw new UserFacingError("The search service is not available right now. Try again soon.", 502);
  }

  const { data } = responseSchema.parse(await response.json());
  return data.sort((a, b) => a.index - b.index).map((item) => item.embedding);
}

/** The text form pgvector reads, such as [0.1,0.2]. */
export function toVectorText(vector: number[]): string {
  return `[${vector.join(",")}]`;
}
