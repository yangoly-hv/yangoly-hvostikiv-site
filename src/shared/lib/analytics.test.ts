import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { trackDonationPaid, trackDonationStarted } from "./analytics";

const store = new Map<string, string>();
const fakeWindow = () => ({
  dataLayer: [] as Record<string, unknown>[],
  clarity: vi.fn(),
  localStorage: {
    getItem: (key: string) => store.get(key) ?? null,
    setItem: (key: string, value: string) => void store.set(key, value),
  },
});

describe("conversion events", () => {
  beforeEach(() => {
    store.clear();
    vi.stubGlobal("window", fakeWindow());
  });
  afterEach(() => vi.unstubAllGlobals());

  it("analytics: donation_started carries the amount, currency and purpose", () => {
    trackDonationStarted({ value: 1038, currency: "UAH", purpose: "foundation", schedule: "monthly" });
    expect(window.dataLayer).toEqual([
      { event: "donation_started", value: 1038, currency: "UAH", donation_purpose: "foundation", donation_schedule: "monthly" },
    ]);
    expect(window.clarity).toHaveBeenCalledWith("event", "donation_started");
  });

  it("analytics: donation_paid is sent once per order reference", () => {
    expect(trackDonationPaid({ transactionId: "order-1", value: 5100, currency: "UAH", purpose: "gift" })).toBe(true);
    expect(trackDonationPaid({ transactionId: "order-1", value: 5100, currency: "UAH", purpose: "gift" })).toBe(false);
    expect(window.dataLayer).toEqual([
      { event: "donation_paid", value: 5100, currency: "UAH", donation_purpose: "gift", transaction_id: "order-1" },
    ]);
  });
});
