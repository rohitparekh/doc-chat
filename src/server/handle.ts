import { UserFacingError } from "@/server/errors";
import { getCurrentUser } from "@/server/session";

/**
 * Wraps an API route: requires a login and turns errors into JSON.
 * Unexpected errors are logged, and the user sees a general message.
 */
export async function handle(work: (userId: string) => Promise<Response>): Promise<Response> {
  try {
    const user = await getCurrentUser();
    if (!user) throw new UserFacingError("Log in to continue.", 401);
    return await work(user.id);
  } catch (error) {
    if (error instanceof UserFacingError) {
      return Response.json({ message: error.message }, { status: error.status });
    }
    console.error(error);
    return Response.json({ message: "Something went wrong. Try again." }, { status: 500 });
  }
}
