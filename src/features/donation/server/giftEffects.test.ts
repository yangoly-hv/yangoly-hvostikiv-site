import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  legacyFetch: vi.fn(),
  createIfNotExists: vi.fn(),
  patchSet: vi.fn(),
  revalidateTag: vi.fn(),
  fetch: vi.fn(),
}));

vi.mock("server-only", () => ({}));
vi.mock("next/cache", () => ({ revalidateTag: mocks.revalidateTag }));
vi.mock("@/shared/lib/exchangeRates.server", () => ({
  getExchangeRates: async () => ({ USD: 42, EUR: 48, source: "live" }),
}));
vi.mock("@/shared/lib/sanity", () => ({
  default: {
    fetch: mocks.legacyFetch,
    createIfNotExists: mocks.createIfNotExists,
    patch: () => ({ set: (value: unknown) => ({ commit: () => mocks.patchSet(value) }) }),
  },
}));

import { encryptJson } from "./wayforpay";
import { applyGiftPurchase, buildManagerMessage, notifyManager, parseChatIds } from "./giftEffects";
import { getEffectsForPaymentStatus } from "./paymentEffects";
import type { DonateOrder, PaymentOccurrence } from "@/shared/types/payment";

const key = Buffer.alloc(32, 3).toString("base64");

const giftOrder: DonateOrder = {
  _id: "donateOrder.DONATE_1",
  origin: "checkout",
  orderReference: "DONATE_1",
  amountMinor: 510000,
  currency: "UAH",
  donationPurpose: "gift",
  donationTargetId: "gift.food60",
  donationTargetName: "Запас корму на місяць, 60 кг",
  donorFullName: "John Miller",
  isAnonymous: false,
  comment: "Stay strong!",
  quantity: 1,
  donorPhotoAssetId: "image-abc-800x600-jpg",
};

const occurrence: PaymentOccurrence = {
  _id: "paymentOccurrence.o1",
  occurrenceId: "o1",
  orderReference: "DONATE_1",
  authCode: "123",
  amountMinor: 510000,
  currency: "UAH",
  paymentStatus: "approved",
  lastProviderProcessingAt: "2026-12-19T10:00:00.000Z",
};

describe("gift effects", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.unstubAllEnvs();
    vi.stubGlobal("fetch", mocks.fetch);
    mocks.fetch.mockResolvedValue({ ok: true });
  });

  it("effects: queues gift and telegram effects for an approved gift payment", () => {
    const kinds = getEffectsForPaymentStatus(giftOrder, "o1", "approved").map((effect) => effect.kind);
    expect(kinds).toEqual(expect.arrayContaining(["gift", "telegram"]));
    const reversed = getEffectsForPaymentStatus(giftOrder, "o1", "reversed").map((effect) => effect.kind);
    expect(reversed).toContain("gift");
    expect(reversed).not.toContain("telegram");
  });

  it("effects: creates a new purchase for the admin queue and flags it big above the threshold", async () => {
    mocks.legacyFetch.mockImplementation(async (query: string) =>
      query.includes("siteSettings") ? { boardThresholdUsd: 100 } : null,
    );
    await applyGiftPurchase(giftOrder, occurrence, "approved");
    expect(mocks.createIfNotExists).toHaveBeenCalledWith(
      expect.objectContaining({
        _id: "giftPurchase.o1",
        _type: "giftPurchase",
        status: "new",
        isBig: true,
        amountUah: 5100,
        donorName: "John Miller",
        comment: "Stay strong!",
        gift: { _type: "reference", _ref: "gift.food60", _weak: true },
        donorPhoto: { _type: "image", asset: { _type: "reference", _ref: "image-abc-800x600-jpg" } },
      }),
    );
  });

  it("effects: keeps a small purchase unflagged and hides the name of an anonymous donor", async () => {
    mocks.legacyFetch.mockImplementation(async (query: string) =>
      query.includes("siteSettings") ? { boardThresholdUsd: 100 } : null,
    );
    await applyGiftPurchase(
      { ...giftOrder, isAnonymous: true },
      { ...occurrence, amountMinor: 45000 },
      "approved",
    );
    const doc = mocks.createIfNotExists.mock.calls[0]![0];
    expect(doc.isBig).toBe(false);
    expect(doc).not.toHaveProperty("donorName");
    expect(doc.isAnonymous).toBe(true);
  });

  it("effects: marks a reversed purchase and never creates it twice", async () => {
    mocks.legacyFetch.mockImplementation(async (query: string) =>
      query.includes("siteSettings") ? {} : { _id: "giftPurchase.o1", status: "confirmed" },
    );
    await applyGiftPurchase(giftOrder, occurrence, "approved");
    expect(mocks.createIfNotExists).not.toHaveBeenCalled();
    await applyGiftPurchase(giftOrder, occurrence, "reversed");
    expect(mocks.patchSet).toHaveBeenCalledWith(expect.objectContaining({ status: "reversed" }));
  });

  it("effects: sends the Telegram notice with the decrypted donor email to every manager chat", async () => {
    vi.stubEnv("TELEGRAM_BOT_TOKEN", "123:abc");
    vi.stubEnv("PAYMENTS_ENCRYPTION_KEY", key);
    mocks.legacyFetch.mockResolvedValue({ boardThresholdUsd: 100, managerTelegramChatIds: "111111, -100222222" });
    const result = await notifyManager(
      { ...giftOrder, donorEmailEncrypted: encryptJson("john@example.com", key) },
      occurrence,
    );
    expect(result).toBe("sent");
    expect(mocks.fetch).toHaveBeenCalledTimes(2);
    const body = JSON.parse(mocks.fetch.mock.calls[0]![1].body);
    expect(body.chat_id).toBe("111111");
    expect(body.text).toContain("Новий подарунок");
    expect(body.text).toContain("john@example.com");
    expect(body.text).toMatch(/5\s100 ₴/u);
    expect(body.text).toContain("giftPurchase.o1");
  });

  it("effects: skips the notice for a small non-gift donation and when the bot is not configured", async () => {
    mocks.legacyFetch.mockResolvedValue({ boardThresholdUsd: 100, managerTelegramChatIds: "111111" });
    const small = await notifyManager(
      { ...giftOrder, donationPurpose: "foundation" },
      { ...occurrence, amountMinor: 20000 },
    );
    expect(small).toBe("skipped");
    const unconfigured = await notifyManager(giftOrder, occurrence);
    expect(unconfigured).toBe("not-configured");
    expect(mocks.fetch).not.toHaveBeenCalled();
  });

  it("effects: escapes donor text in the Telegram HTML message", () => {
    const text = buildManagerMessage({
      order: { ...giftOrder, comment: "<script>x</script>" },
      amountUah: 5100,
      usdRate: 42,
      isBig: true,
      occurrenceId: "o1",
    });
    expect(text).not.toContain("<script>");
    expect(text).toContain("≈ $121");
  });

  it("effects: reads chat ids separated by commas, spaces or new lines", () => {
    expect(parseChatIds("111111,\n-100222222 abc 33")).toEqual(["111111", "-100222222"]);
  });
});
