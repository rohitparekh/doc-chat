import { extractText, getDocumentProxy } from "unpdf";
import { UserFacingError } from "@/server/errors";

export type Page = { number: number | null; text: string };

/** Reads the text of a file. PDF pages keep their number for citations. */
export async function extractPages(filename: string, bytes: Uint8Array): Promise<Page[]> {
  const pages = filename.toLowerCase().endsWith(".pdf") ? await readPdf(bytes) : [readText(bytes)];

  if (pages.every((page) => page.text.trim() === "")) {
    throw new UserFacingError("No text was found in this file. Scanned PDFs are not supported.", 422);
  }
  return pages;
}

async function readPdf(bytes: Uint8Array): Promise<Page[]> {
  try {
    const { text } = await extractText(await getDocumentProxy(bytes));
    return text.map((pageText, index) => ({ number: index + 1, text: pageText }));
  } catch {
    throw new UserFacingError("This PDF could not be read. It may be damaged or need a password.", 422);
  }
}

function readText(bytes: Uint8Array): Page {
  try {
    const text = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
    // PostgreSQL cannot store this character, and it means the file is not text.
    if (text.includes("\0")) throw new Error("Binary file");
    return { number: null, text };
  } catch {
    throw new UserFacingError("This file is not plain text. Save it as UTF-8 and try again.", 422);
  }
}
