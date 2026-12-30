/**
 * Biweekly report periods: fixed 14-day windows (Monday to Sunday of the
 * next week, Kyiv calendar) counted from an anchor Monday, so every run
 * agrees on the same boundaries.
 */
const ANCHOR = Date.UTC(2026, 11, 7); // Monday 7 December 2026
const DAY = 24 * 60 * 60 * 1000;
const PERIOD_DAYS = 14;

const toIsoDate = (time: number) => new Date(time).toISOString().slice(0, 10);

/** Today's date in Kyiv as YYYY-MM-DD. */
export const kyivDate = (now = new Date()) =>
  new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Kyiv", year: "numeric", month: "2-digit", day: "2-digit" }).format(now);

export type ReportPeriod = { start: string; end: string; id: string };

/** The last 14-day window that has fully ended before `today` (YYYY-MM-DD). */
export const lastFinishedPeriod = (today: string): ReportPeriod | null => {
  const todayTime = Date.parse(`${today}T00:00:00Z`);
  const elapsedPeriods = Math.floor((todayTime - ANCHOR) / (PERIOD_DAYS * DAY));
  if (elapsedPeriods < 1) return null;
  const startTime = ANCHOR + (elapsedPeriods - 1) * PERIOD_DAYS * DAY;
  const start = toIsoDate(startTime);
  const end = toIsoDate(startTime + (PERIOD_DAYS - 1) * DAY);
  return { start, end, id: `giftReport-${start}` };
};

/** UTC instants bounding a Kyiv-calendar period, for querying payment timestamps. */
export const periodBounds = ({ start, end }: Pick<ReportPeriod, "start" | "end">) => {
  // Kyiv is UTC+2 in winter and UTC+3 in summer; widen by the offset of each boundary day.
  const offsetHours = (date: string) => {
    const probe = new Date(`${date}T12:00:00Z`);
    const kyivHour = Number(
      new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Kyiv", hour: "2-digit", hour12: false }).format(probe),
    );
    return kyivHour - 12;
  };
  const from = new Date(Date.parse(`${start}T00:00:00Z`) - offsetHours(start) * 3600 * 1000).toISOString();
  const to = new Date(Date.parse(`${end}T00:00:00Z`) + DAY - offsetHours(end) * 3600 * 1000).toISOString();
  return { from, to };
};

export type PurchaseRow = { giftTitle?: string | null; quantity?: number | null; amountUah?: number | null };

/** Groups the period's purchases by gift: count of items and money. */
export const summarizePurchases = (rows: readonly PurchaseRow[]) => {
  const byGift = new Map<string, { giftTitle: string; count: number; amountUah: number }>();
  let catalogUah = 0;
  for (const row of rows) {
    const title = row.giftTitle?.trim();
    const amount = typeof row.amountUah === "number" && row.amountUah > 0 ? row.amountUah : 0;
    if (!title || !amount) continue;
    const quantity = typeof row.quantity === "number" && row.quantity > 0 ? row.quantity : 1;
    const current = byGift.get(title) ?? { giftTitle: title, count: 0, amountUah: 0 };
    current.count += quantity;
    current.amountUah += amount;
    byGift.set(title, current);
    catalogUah += amount;
  }
  const items = [...byGift.values()].sort((a, b) => b.amountUah - a.amountUah);
  return { items, catalogUah: Math.round(catalogUah), purchasesCount: rows.filter((r) => r.giftTitle && r.amountUah).length };
};
