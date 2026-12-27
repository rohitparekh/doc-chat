import type { RequestKind } from "@/generated/prisma/enums";
import { db } from "@/server/db";
import { UserFacingError } from "@/server/errors";

const HOURLY_LIMITS: Record<RequestKind, number> = { QUESTION: 20, UPLOAD: 20 };
const HOUR_IN_MS = 60 * 60 * 1000;

/** Records a request, or throws when the user has reached the hourly limit. */
export async function recordRequest(userId: string, kind: RequestKind): Promise<string> {
  return db.$transaction(async (tx) => {
    // One request at a time for each user, so parallel requests cannot pass the limit.
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${userId}))`;

    const since = new Date(Date.now() - HOUR_IN_MS);
    const used = await tx.requestLog.count({ where: { userId, kind, createdAt: { gt: since } } });
    if (used >= HOURLY_LIMITS[kind]) {
      const things = kind === "QUESTION" ? "questions" : "uploads";
      throw new UserFacingError(`You have reached the limit of ${HOURLY_LIMITS[kind]} ${things} an hour.`, 429);
    }

    const log = await tx.requestLog.create({ data: { userId, kind } });
    return log.id;
  });
}
