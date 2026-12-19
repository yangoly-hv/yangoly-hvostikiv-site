import { NextResponse } from "next/server";

import { kyivDate } from "@/features/gifts/model/reportPeriod";
import { draftLastGiftReport } from "@/features/gifts/server/giftReports";
import { hasValidCronSecret } from "@/shared/lib/cronAuth.server";
import { getRequiredEnv } from "@/shared/lib/env.server";

export const dynamic = "force-dynamic";

/**
 * Daily. When a two-week period has ended, drafts its gift report in the
 * Studio (once). Nothing reaches the site until the manager publishes it.
 */
export async function GET(request: Request) {
  try {
    const secret = getRequiredEnv("CRON_SECRET");
    if (!hasValidCronSecret(request, secret)) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const result = await draftLastGiftReport(kyivDate());
    return NextResponse.json(result);
  } catch (error) {
    console.error("Gift report cron failed", { error: error instanceof Error ? error.message : "unknown" });
    return NextResponse.json({ status: "failed" }, { status: 500 });
  }
}
