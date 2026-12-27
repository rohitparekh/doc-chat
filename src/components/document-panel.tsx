"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { FormMessage } from "@/components/ui/form-message";
import { errorMessage, request } from "@/lib/request";
import { FILE_TYPES, findFileProblem, MAX_DOCUMENTS } from "@/lib/validation";

type Document = { id: string; filename: string; sizeBytes: number; chunkCount: number };

export function DocumentPanel({ documents }: { documents: Document[] }) {
  const router = useRouter();
  const [error, setError] = useState<string>();
  const [busy, setBusy] = useState<string>();

  async function run(label: string, work: () => Promise<unknown>) {
    setBusy(label);
    setError(undefined);
    try {
      await work();
      router.refresh();
    } catch (problem) {
      setError(errorMessage(problem));
    } finally {
      setBusy(undefined);
    }
  }

  async function handleFile(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = ""; // Lets people choose the same file again.
    if (!file) return;

    const problem = findFileProblem(file);
    if (problem) return setError(problem);

    const body = new FormData();
    body.set("file", file);
    await run(`Reading ${file.name}…`, () => request("/api/documents", { method: "POST", body }));
  }

  function handleDelete(document: Document) {
    if (!window.confirm(`Delete "${document.filename}"?`)) return;
    void run("Deleting…", () => request(`/api/documents/${document.id}`, { method: "DELETE" }));
  }

  return (
    <section aria-labelledby="documents" className="space-y-4">
      <h2 id="documents">
        Your documents ({documents.length} of {MAX_DOCUMENTS})
      </h2>
      <div className="space-y-1">
        <label
          className={`flex min-h-11 items-center justify-center rounded-md bg-ink px-4 font-bold text-white focus-within:outline-3 focus-within:outline-offset-2 focus-within:outline-accent ${busy ? "opacity-60" : "cursor-pointer hover:bg-accent"}`}
        >
          Upload a document
          <input
            type="file"
            accept={FILE_TYPES.join(",")}
            onChange={handleFile}
            disabled={Boolean(busy)}
            className="sr-only"
          />
        </label>
        <p className="text-sm text-muted">PDF, TXT or Markdown, up to 5 MB.</p>
      </div>
      <p role="status" className="text-sm font-bold empty:hidden">
        {busy}
      </p>
      <FormMessage message={error} />
      <ul className="space-y-2">
        {documents.map((document) => (
          <li key={document.id} className="flex items-start gap-3 rounded-md bg-card px-3 py-2">
            <div className="min-w-0 flex-1">
              <p className="font-bold break-words">{document.filename}</p>
              <p className="text-sm text-muted">
                {formatSize(document.sizeBytes)}, {document.chunkCount}{" "}
                {document.chunkCount === 1 ? "passage" : "passages"}
              </p>
            </div>
            <button
              type="button"
              onClick={() => handleDelete(document)}
              disabled={Boolean(busy)}
              aria-label={`Delete ${document.filename}`}
              className="min-h-11 text-sm text-danger underline underline-offset-4 disabled:opacity-60"
            >
              Delete
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}

function formatSize(bytes: number): string {
  return bytes < 1024 * 1024
    ? `${Math.ceil(bytes / 1024)} KB`
    : `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}
