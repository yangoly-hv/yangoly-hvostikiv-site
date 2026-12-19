import "server-only";

import { lastFinishedPeriod, periodBounds, summarizePurchases, type PurchaseRow, type ReportPeriod } from "../model/reportPeriod";

type DraftResult =
  | { status: "created"; id: string; period: ReportPeriod }
  | { status: "exists"; id: string }
  | { status: "too-early" };

/**
 * Creates the draft biweekly report for the last finished period, once.
 * The draft stays invisible on the site until the manager publishes it.
 */
export async function draftLastGiftReport(today: string): Promise<DraftResult> {
  const period = lastFinishedPeriod(today);
  if (!period) return { status: "too-early" };

  const [{ default: contentClient }, { getPaymentsClient }] = await Promise.all([
    import("@/shared/lib/sanity"),
    import("@/shared/lib/sanity.payments"),
  ]);

  const existing = await contentClient.fetch<string | null>(
    `*[_id in [$id, "drafts." + $id]][0]._id`,
    { id: period.id },
  );
  if (existing) return { status: "exists", id: existing };

  const { from, to } = periodBounds(period);
  const [purchases, payments] = await Promise.all([
    contentClient.fetch<PurchaseRow[]>(
      `*[_type == "giftPurchase" && status != "reversed" && paidAt >= $from && paidAt < $to]{ giftTitle, quantity, amountUah }`,
      { from, to },
    ),
    getPaymentsClient().fetch<{ count: number; totalMinor: number | null }>(
      `{
        "count": count(*[_type == "paymentOccurrence" && paymentStatus == "approved" && lastProviderProcessingAt >= $from && lastProviderProcessingAt < $to]),
        "totalMinor": math::sum(*[_type == "paymentOccurrence" && paymentStatus == "approved" && lastProviderProcessingAt >= $from && lastProviderProcessingAt < $to].amountMinor)
      }`,
      { from, to },
    ),
  ]);

  const summary = summarizePurchases(purchases ?? []);
  const id = `drafts.${period.id}`;
  await contentClient.createIfNotExists({
    _id: id,
    _type: "giftReport",
    periodStart: period.start,
    periodEnd: period.end,
    slug: { _type: "slug", current: period.start },
    items: summary.items.map((item, index) => ({ _key: `i${index}`, _type: "giftReportItem", ...item })),
    purchasesCount: summary.purchasesCount,
    catalogUah: summary.catalogUah,
    paymentsCount: payments?.count ?? 0,
    donationsUah: Math.round((payments?.totalMinor ?? 0) / 100),
  });
  return { status: "created", id, period };
}
