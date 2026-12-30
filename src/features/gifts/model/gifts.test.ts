import { describe, expect, it } from "vitest";

import { recentBoard, topDonors } from "./board";
import { countByCategory, filterGifts, sortGifts, toApproxUsd } from "./sort";
import type { BoardEntry, Gift } from "./types";

const gift = (over: Partial<Gift>): Gift => ({
  id: "g", slug: "g", title: "G", category: "food", priceUah: 100, allowCustomAmount: false, minAmountUah: 1,
  imageUrl: null, imageAlt: "", shortDescription: "", why: "", recipient: "", isUrgent: false, rank: 0, ...over,
});

const entry = (over: Partial<BoardEntry>): BoardEntry => ({
  id: "e", giftTitle: "Корм", giftSlug: null, quantity: 1, amountUah: 5000, donorName: "John", comment: "",
  shelterReply: "", donorPhotoUrl: null, reportPhotoUrl: null, date: "2026-12-01", ...over,
});

describe("gift catalog", () => {
  const gifts = [
    gift({ id: "a", priceUah: 900, rank: 2 }),
    gift({ id: "b", priceUah: 300, rank: 3, isUrgent: true, category: "treatment" }),
    gift({ id: "c", priceUah: 20000, rank: 1 }),
  ];

  it("sorts most needed with urgent first, then by price", () => {
    expect(sortGifts(gifts, "needed").map((g) => g.id)).toEqual(["b", "c", "a"]);
    expect(sortGifts(gifts, "cheap").map((g) => g.id)).toEqual(["b", "a", "c"]);
    expect(sortGifts(gifts, "expensive").map((g) => g.id)).toEqual(["c", "a", "b"]);
  });

  it("filters and counts by category", () => {
    expect(filterGifts(gifts, "treatment").map((g) => g.id)).toEqual(["b"]);
    expect(countByCategory(gifts)).toEqual({ all: 3, food: 2, treatment: 1 });
  });

  it("rounds the dollar hint", () => {
    expect(toApproxUsd(5100, 42)).toBe(121);
  });
});

describe("thank-you board", () => {
  const entries = [
    entry({ id: "1", donorName: "John Miller", amountUah: 5100, date: "2026-12-06" }),
    entry({ id: "2", donorName: "john  miller", amountUah: 900, date: "2026-12-08" }),
    entry({ id: "3", donorName: "Олена", amountUah: 5400, date: "2026-12-05" }),
    entry({ id: "4", donorName: null, amountUah: 90000, date: "2026-12-07" }),
    entry({ id: "5", donorName: "Андрій", amountUah: 1200, date: "2026-12-09" }),
  ];

  it("shows recent purchases at or above the threshold, newest first", () => {
    expect(recentBoard(entries, 4200).map((e) => e.id)).toEqual(["4", "1", "3"]);
  });

  it("sums a donor's purchases into the top list and skips anonymous ones", () => {
    const top = topDonors(entries, 4200);
    expect(top.map((d) => [d.name, d.totalUah, d.purchases])).toEqual([
      ["John Miller", 6000, 2],
      ["Олена", 5400, 1],
    ]);
  });
});
