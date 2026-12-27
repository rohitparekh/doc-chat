import { z } from "zod";

export const MIN_PASSWORD_LENGTH = 8;

export const MAX_FILE_BYTES = 5 * 1024 * 1024;
export const MAX_CHARACTERS = 400_000;
export const MAX_DOCUMENTS = 20;
export const MAX_QUESTION_LENGTH = 500;
export const FILE_TYPES = [".pdf", ".txt", ".md"];

export const questionSchema = z.object({
  question: z
    .string()
    .trim()
    .min(1, "Type a question first.")
    .max(MAX_QUESTION_LENGTH, `Use ${MAX_QUESTION_LENGTH} characters or fewer.`),
});

/** Returns what is wrong with a file, or null. Used in the browser and on the server. */
export function findFileProblem(file: { name: string; size: number }): string | null {
  if (!FILE_TYPES.some((type) => file.name.toLowerCase().endsWith(type))) {
    return "Choose a PDF, TXT or Markdown (.md) file.";
  }
  if (file.name.length > 200) return "The file name is too long.";
  if (file.size === 0) return "This file is empty.";
  if (file.size > MAX_FILE_BYTES) return "This file is larger than 5 MB.";
  return null;
}
