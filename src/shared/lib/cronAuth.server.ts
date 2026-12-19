import "server-only";

import crypto from "node:crypto";

/** Vercel cron calls carry `Authorization: Bearer <CRON_SECRET>`; compared in constant time. */
export const hasValidCronSecret = (request: Request, secret: string) => {
  const provided = request.headers.get("authorization")?.replace(/^Bearer\s+/i, "") ?? "";
  const expectedBuffer = Buffer.from(secret, "utf8");
  const providedBuffer = Buffer.from(provided, "utf8");
  return expectedBuffer.length === providedBuffer.length && crypto.timingSafeEqual(expectedBuffer, providedBuffer);
};
