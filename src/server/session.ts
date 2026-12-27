import { headers } from "next/headers";
import { auth } from "@/server/auth";

/** The logged-in user, or null. */
export async function getCurrentUser() {
  const session = await auth.api.getSession({ headers: await headers() });
  return session?.user ?? null;
}
