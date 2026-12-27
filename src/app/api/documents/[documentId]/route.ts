import { deleteDocument } from "@/server/documents";
import { handle } from "@/server/handle";

export function DELETE(_request: Request, { params }: RouteContext<"/api/documents/[documentId]">) {
  return handle(async (userId) => {
    await deleteDocument(userId, (await params).documentId);
    return new Response(null, { status: 204 });
  });
}
