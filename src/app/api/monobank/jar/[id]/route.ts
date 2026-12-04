import { NextResponse } from "next/server";

import { getActiveCollectionDocuments } from "@/features/collections/server/data";
import { parseLongJarId } from "@/features/monobank/model/parseLongJarId";
import { getMonobankJarStatus } from "@/features/monobank/server/getJarStatus";

export const dynamic = "force-dynamic";

/**
 * Live progress for a fundraiser's Monobank jar. Pages stay fully static; cards
 * fetch this after load. Freshness comes from the CDN (s-maxage), not from ISR,
 * so it costs no ISR writes. Only jars of active fundraisers are served, so the
 * route can't be used as an open proxy to the Monobank API.
 */
const CDN_CACHE = "public, max-age=0, s-maxage=120, stale-while-revalidate=600";
const CDN_CACHE_ERROR = "public, max-age=0, s-maxage=30";

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const longJarId = parseLongJarId(decodeURIComponent(id));
  if (!longJarId) {
    return NextResponse.json({ error: "Invalid jar" }, { status: 400 });
  }

  const collections = await getActiveCollectionDocuments();
  const isKnownJar = collections.some(
    (doc) => doc.monobankLongJarId && parseLongJarId(doc.monobankLongJarId) === longJarId,
  );
  if (!isKnownJar) {
    return NextResponse.json(
      { error: "Unknown jar" },
      { status: 404, headers: { "Cache-Control": CDN_CACHE_ERROR } },
    );
  }

  const status = await getMonobankJarStatus(longJarId);
  if (!status) {
    return NextResponse.json(
      { error: "Jar unavailable" },
      { status: 502, headers: { "Cache-Control": CDN_CACHE_ERROR } },
    );
  }

  return NextResponse.json(
    { balanceUah: status.balanceUah, goalUah: status.goalUah, jarUrl: status.jarUrl },
    { headers: { "Cache-Control": CDN_CACHE } },
  );
}
