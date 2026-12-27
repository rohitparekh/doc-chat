import { redirect } from "next/navigation";
import { Chat } from "@/components/chat";
import { DocumentPanel } from "@/components/document-panel";
import { LogoutButton } from "@/components/logout-button";
import { listDocuments } from "@/server/documents";
import { getCurrentUser } from "@/server/session";

export default async function HomePage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const documents = await listDocuments(user.id);

  return (
    <div className="flex min-h-dvh flex-col lg:h-dvh lg:flex-row">
      <aside className="flex flex-col gap-6 bg-surface p-5 lg:w-80 lg:overflow-y-auto">
        <div className="flex items-center justify-between">
          <p className="font-serif text-2xl font-medium">Marginal</p>
          <LogoutButton />
        </div>
        <DocumentPanel documents={documents} />
      </aside>
      <main className="flex min-h-0 flex-1 flex-col">
        <Chat hasDocuments={documents.length > 0} />
      </main>
    </div>
  );
}
