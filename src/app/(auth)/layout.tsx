import { redirect } from "next/navigation";
import { getCurrentUser } from "@/server/session";

export default async function AuthLayout({ children }: { children: React.ReactNode }) {
  if (await getCurrentUser()) redirect("/");

  return (
    <div className="grid min-h-dvh lg:grid-cols-2">
      <main className="flex items-center px-4 py-10 sm:px-16">
        <div className="w-full max-w-sm">{children}</div>
      </main>
      <aside className="flex items-center bg-surface px-4 py-10 sm:px-16">
        <p className="max-w-md font-serif text-2xl leading-relaxed sm:text-3xl sm:leading-relaxed">
          Ask your documents a question. <mark>Every answer shows the words it came from</mark>, and when the answer
          is not there, it says so.
        </p>
      </aside>
    </div>
  );
}
