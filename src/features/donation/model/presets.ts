import type { AppLocale } from "@/shared/config/site";

import type { DonationCurrency } from "./purpose";

export const donationPresets: Record<DonationCurrency, readonly number[]> = {
  UAH: [200, 500, 1000, 2000],
  USD: [10, 25, 50, 100],
  EUR: [10, 25, 50, 100],
};

/** Ukrainian visitors give in hryvnias; the English site offers dollars and euros first. */
export const currenciesForLocale = (locale: AppLocale): DonationCurrency[] =>
  locale === "en" ? ["USD", "EUR", "UAH"] : ["UAH"];

/** A safe prefill from ?amount= (hero chips). */
export const parseAmountParam = (value: string | null | undefined) => {
  const amount = Number(value);
  return Number.isInteger(amount) && amount >= 1 && amount <= 1_000_000 ? amount : undefined;
};
