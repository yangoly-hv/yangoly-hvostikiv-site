import type { Gift, GiftCategory, GiftSort } from "./types";

/** Catalog order: urgent first, then the fund's own order, for "most needed". */
export const sortGifts = (gifts: readonly Gift[], sort: GiftSort): Gift[] => {
  const priced = (gift: Gift) => gift.priceUah ?? gift.minAmountUah;
  const copy = [...gifts];
  if (sort === "cheap") return copy.sort((a, b) => priced(a) - priced(b) || a.rank - b.rank);
  if (sort === "expensive") return copy.sort((a, b) => priced(b) - priced(a) || a.rank - b.rank);
  return copy.sort((a, b) => Number(b.isUrgent) - Number(a.isUrgent) || a.rank - b.rank);
};

export const filterGifts = (gifts: readonly Gift[], category: GiftCategory | "all") =>
  category === "all" ? [...gifts] : gifts.filter((gift) => gift.category === category);

export const countByCategory = (gifts: readonly Gift[]) => {
  const counts: Record<string, number> = { all: gifts.length };
  for (const gift of gifts) if (gift.category) counts[gift.category] = (counts[gift.category] ?? 0) + 1;
  return counts;
};

/** Whole dollars for a hryvnia amount, for the "≈ $" hint. */
export const toApproxUsd = (uah: number, usdRate: number) => Math.max(1, Math.round(uah / usdRate));
