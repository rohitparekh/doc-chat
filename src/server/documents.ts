import { MAX_CHARACTERS, MAX_DOCUMENTS } from "@/lib/validation";
import { db } from "@/server/db";
import { embed, toVectorText } from "@/server/embeddings";
import { UserFacingError } from "@/server/errors";
import { chunkPages } from "@/server/ingest/chunk";
import { extractPages } from "@/server/ingest/extract";

// Every function takes the user's id and uses it in the query,
// so nobody can reach another person's documents.

export function listDocuments(userId: string) {
  return db.document.findMany({
    where: { userId },
    orderBy: { createdAt: "desc" },
    select: { id: true, filename: true, sizeBytes: true, chunkCount: true },
  });
}

export async function addDocument(userId: string, filename: string, bytes: Uint8Array) {
  if ((await db.document.count({ where: { userId } })) >= MAX_DOCUMENTS) {
    throw new UserFacingError(`You can keep up to ${MAX_DOCUMENTS} documents. Delete one first.`, 409);
  }

  const sizeBytes = bytes.byteLength;
  const pages = await extractPages(filename, bytes);
  if (pages.reduce((total, page) => total + page.text.length, 0) > MAX_CHARACTERS) {
    throw new UserFacingError("This document has too much text. Split it into smaller files.", 422);
  }

  const chunks = chunkPages(pages);
  const vectors = await embed(
    chunks.map((chunk) => chunk.content),
    "document",
  );

  // Saved together, so a document is never searchable by halves.
  await db.$transaction(async (tx) => {
    const document = await tx.document.create({
      data: { userId, filename, sizeBytes, chunkCount: chunks.length },
    });
    await tx.$executeRaw`
      INSERT INTO "Chunk" ("documentId", "position", "page", "content", "embedding")
      SELECT ${document.id}, item.position, item.page, item.content, item.embedding::vector
      FROM unnest(
        ${chunks.map((_, index) => index)}::int[],
        ${chunks.map((chunk) => chunk.page)}::int[],
        ${chunks.map((chunk) => chunk.content)}::text[],
        ${vectors.map(toVectorText)}::text[]
      ) AS item(position, page, content, embedding)`;
  });
}

export async function deleteDocument(userId: string, documentId: string) {
  const { count } = await db.document.deleteMany({ where: { id: documentId, userId } });
  if (count === 0) throw new UserFacingError("Document not found.", 404);
}
