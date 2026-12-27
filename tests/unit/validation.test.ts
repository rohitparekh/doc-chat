import { describe, expect, it } from "vitest";
import { findFileProblem, MAX_FILE_BYTES, questionSchema } from "@/lib/validation";

describe("findFileProblem", () => {
  it.each(["notes.md", "NOTES.TXT", "report.pdf"])("accepts %s", (name) => {
    expect(findFileProblem({ name, size: 100 })).toBeNull();
  });

  it.each([
    ["the wrong type", { name: "photo.png", size: 100 }],
    ["an empty file", { name: "notes.md", size: 0 }],
    ["a file that is too large", { name: "notes.md", size: MAX_FILE_BYTES + 1 }],
  ])("rejects %s", (_case, file) => {
    expect(findFileProblem(file)).not.toBeNull();
  });
});

describe("questionSchema", () => {
  it("rejects blank and very long questions", () => {
    expect(questionSchema.safeParse({ question: "  " }).success).toBe(false);
    expect(questionSchema.safeParse({ question: "x".repeat(501) }).success).toBe(false);
    expect(questionSchema.safeParse(null).success).toBe(false);
  });
});
