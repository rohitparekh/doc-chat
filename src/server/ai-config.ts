// The models and their prices sit together, so they are changed together.
// Prices are US dollars for one million tokens, checked in December 2026.

export const ANSWER_MODEL = { id: "claude-opus-5-6", inputPrice: 4, outputPrice: 20 };

export const EMBEDDING_MODEL = {
  id: "voyage-4",
  /** Must match the size of the vector column in prisma/schema.prisma. */
  dimensions: 1024,
};

export function answerCost(usage: { inputTokens: number; outputTokens: number }): number {
  return (
    (usage.inputTokens * ANSWER_MODEL.inputPrice + usage.outputTokens * ANSWER_MODEL.outputPrice) / 1_000_000
  );
}
