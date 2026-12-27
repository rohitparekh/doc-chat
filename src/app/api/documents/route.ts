import { findFileProblem, MAX_FILE_BYTES } from "@/lib/validation";
import { addDocument } from "@/server/documents";
import { UserFacingError } from "@/server/errors";
import { handle } from "@/server/handle";
import { recordRequest } from "@/server/rate-limit";

// The form around the file adds a little to its size.
const MAX_BODY_BYTES = MAX_FILE_BYTES + 10_000;

export function POST(request: Request) {
  return handle(async (userId) => {
    // Checked first, so a huge upload is refused before it is read into memory.
    const length = Number(request.headers.get("content-length"));
    if (!length || length > MAX_BODY_BYTES) throw new UserFacingError("This file is larger than 5 MB.", 413);

    const file = (await request.formData().catch(() => null))?.get("file");
    if (!(file instanceof File)) throw new UserFacingError("Choose a file to upload.", 400);

    const problem = findFileProblem(file);
    if (problem) throw new UserFacingError(problem, 400);

    await recordRequest(userId, "UPLOAD");
    await addDocument(userId, file.name, new Uint8Array(await file.arrayBuffer()));
    return new Response(null, { status: 201 });
  });
}
