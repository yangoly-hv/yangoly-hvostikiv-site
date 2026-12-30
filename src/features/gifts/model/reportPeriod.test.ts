import { describe, expect, it } from "vitest";

import { kyivDate, lastFinishedPeriod, periodBounds, summarizePurchases } from "./reportPeriod";

describe("biweekly gift reports", () => {
  it("reports: picks the last fully finished two-week window", () => {
    expect(lastFinishedPeriod("2026-12-20")).toBeNull();
    expect(lastFinishedPeriod("2026-12-21")).toEqual({ start: "2026-12-07", end: "2026-12-20", id: "giftReport-2026-12-07" });
    expect(lastFinishedPeriod("2027-01-03")).toEqual({ start: "2026-12-07", end: "2026-12-20", id: "giftReport-2026-12-07" });
    expect(lastFinishedPeriod("2027-01-04")?.start).toBe("2026-12-21");
  });

  it("reports: bounds a Kyiv period in UTC across winter and summer time", () => {
    expect(periodBounds({ start: "2026-12-07", end: "2026-12-20" })).toEqual({
      from: "2026-12-06T22:00:00.000Z",
      to: "2026-12-20T22:00:00.000Z",
    });
    expect(periodBounds({ start: "2027-06-07", end: "2027-06-20" }).from).toBe("2027-06-06T21:00:00.000Z");
  });

  it("reports: groups purchases by gift with item counts and money", () => {
    const summary = summarizePurchases([
      { giftTitle: "Корм для собак, 10 кг", quantity: 2, amountUah: 1700 },
      { giftTitle: "Корм для собак, 10 кг", quantity: 1, amountUah: 850 },
      { giftTitle: "Секція вольєра", quantity: 1, amountUah: 25000 },
      { giftTitle: "", quantity: 1, amountUah: 100 },
    ]);
    expect(summary.items).toEqual([
      { giftTitle: "Секція вольєра", count: 1, amountUah: 25000 },
      { giftTitle: "Корм для собак, 10 кг", count: 3, amountUah: 2550 },
    ]);
    expect(summary.catalogUah).toBe(27550);
    expect(summary.purchasesCount).toBe(3);
  });

  it("reports: reads today's date on the Kyiv calendar", () => {
    expect(kyivDate(new Date("2026-12-20T22:30:00Z"))).toBe("2026-12-21");
  });
});
