import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
const mocks = vi.hoisted(() => ({
  contentFetch: vi.fn(),
  createIfNotExists: vi.fn(),
  paymentsFetch: vi.fn(),
}));
vi.mock("@/shared/lib/sanity", () => ({
  default: { fetch: mocks.contentFetch, createIfNotExists: mocks.createIfNotExists },
}));
vi.mock("@/shared/lib/sanity.payments", () => ({ getPaymentsClient: () => ({ fetch: mocks.paymentsFetch }) }));

import { draftLastGiftReport } from "./giftReports";

describe("draftLastGiftReport", () => {
  beforeEach(() => vi.clearAllMocks());

  it("reports: drafts the finished period with catalog and site totals", async () => {
    mocks.contentFetch
      .mockResolvedValueOnce(null)
      .mockResolvedValueOnce([
        { giftTitle: "Корм для собак, 10 кг", quantity: 2, amountUah: 1700 },
        { giftTitle: "Секція вольєра", quantity: 1, amountUah: 25000 },
      ]);
    mocks.paymentsFetch.mockResolvedValue({ count: 9, totalMinor: 4_120_050 });

    const result = await draftLastGiftReport("2026-12-22");

    expect(result).toMatchObject({ status: "created", id: "drafts.giftReport-2026-12-07" });
    expect(mocks.contentFetch.mock.calls[1]?.[1]).toEqual({ from: "2026-12-06T22:00:00.000Z", to: "2026-12-20T22:00:00.000Z" });
    expect(mocks.createIfNotExists).toHaveBeenCalledWith(
      expect.objectContaining({
        _id: "drafts.giftReport-2026-12-07",
        _type: "giftReport",
        periodStart: "2026-12-07",
        periodEnd: "2026-12-20",
        catalogUah: 26700,
        purchasesCount: 2,
        paymentsCount: 9,
        donationsUah: 41201,
        items: [
          expect.objectContaining({ giftTitle: "Секція вольєра", count: 1, amountUah: 25000 }),
          expect.objectContaining({ giftTitle: "Корм для собак, 10 кг", count: 2, amountUah: 1700 }),
        ],
      }),
    );
  });

  it("reports: does nothing when the period's report already exists", async () => {
    mocks.contentFetch.mockResolvedValueOnce("giftReport-2026-12-07");
    await expect(draftLastGiftReport("2026-12-22")).resolves.toEqual({ status: "exists", id: "giftReport-2026-12-07" });
    expect(mocks.createIfNotExists).not.toHaveBeenCalled();
    expect(mocks.paymentsFetch).not.toHaveBeenCalled();
  });
});
