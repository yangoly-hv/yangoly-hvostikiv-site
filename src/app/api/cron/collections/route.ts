import crypto from "node:crypto";

import { revalidatePath, revalidateTag } from "next/cache";
import { NextResponse } from "next/server";

import { getRequiredEnv } from "@/shared/lib/env.server";
import { locales, localizedPath } from "@/shared/config/site";
import { sanityTags } from "@/shared/lib/sanityTags";

export const dynamic = "force-dynamic";

const hasValidCronSecret = (request: Request, secret: string) => {
  const provided = request.headers.get("authorization")?.replace(/^Bearer\s+/i, "") ?? "";
  const expectedBuffer = Buffer.from(secret, "utf8");
  const providedBuffer = Buffer.from(provided, "utf8");
  return (
    expectedBuffer.length === providedBuffer.length &&
    crypto.timingSafeEqual(expectedBuffer, providedBuffer)
  );
};

/**
 * Daily, just after midnight in Kyiv: drop fundraisers whose end date has
 * passed. One regeneration of the home and /fundraisers pages per day.
 */
export async function GET(request: Request) {
  try {
    const secret = getRequiredEnv("CRON_SECRET");
    if (!hasValidCronSecret(request, secret)) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    revalidateTag(sanityTags.collectionsList, { expire: 0 });
    for (const locale of locales) {
      revalidatePath(localizedPath(locale));
      revalidatePath(localizedPath(locale, "/fundraisers"));
    }

    return NextResponse.json({ revalidated: true });
  } catch (error) {
    console.error("Collections expiry cron failed", {
      error: error instanceof Error ? error.message : "unknown",
    });
    return NextResponse.json({ revalidated: false }, { status: 500 });
  }
}
