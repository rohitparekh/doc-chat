import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { EMBEDDING_MODEL } from "@/server/ai-config";
import { db } from "@/server/db";
import { addDocument, deleteDocument, listDocuments } from "@/server/documents";
import { recordRequest } from "@/server/rate-limit";
import { searchPassages } from "@/server/search";

// Uses a real database and a fake embedding service that gives every text the same vector.
// That way only the user filter can keep one person's passages away from another.
const users = ["test-ana", "test-ben"];
const text = (value: string) => new TextEncoder().encode(value);

beforeAll(async () => {
  vi.stubGlobal("fetch", async (_url: string, init: RequestInit) => {
    const { input } = JSON.parse(String(init.body)) as { input: string[] };
    const embedding = Array(EMBEDDING_MODEL.dimensions).fill(0.5);
    return Response.json({ data: input.map((_, index) => ({ index, embedding })) });
  });
  await db.user.deleteMany({ where: { id: { in: users } } });
  await db.user.createMany({ data: users.map((id) => ({ id, name: id, email: `${id}@example.com` })) });
  await addDocument("test-ana", "ana.md", text("Ana's private note."));
  await addDocument("test-ben", "ben.md", text("Ben's private note."));
});

afterAll(async () => {
  await db.user.deleteMany({ where: { id: { in: users } } });
  await db.$disconnect();
});

describe("documents of different users", () => {
  it("are listed and searched separately", async () => {
    expect((await listDocuments("test-ana")).map((document) => document.filename)).toEqual(["ana.md"]);
    expect(await searchPassages("test-ana", "private note")).toEqual([
      { filename: "ana.md", page: null, content: "Ana's private note." },
    ]);
  });

  it("cannot be deleted by someone else", async () => {
    const [document] = await listDocuments("test-ben");
    await expect(deleteDocument("test-ana", document!.id)).rejects.toThrow("Document not found.");
    expect(await listDocuments("test-ben")).toHaveLength(1);
  });
});

describe("recordRequest", () => {
  it("allows 20 questions an hour, even when they arrive together", async () => {
    const results = await Promise.allSettled(
      Array.from({ length: 25 }, () => recordRequest("test-ana", "QUESTION")),
    );
    expect(results.filter((result) => result.status === "fulfilled")).toHaveLength(20);
  });
});
