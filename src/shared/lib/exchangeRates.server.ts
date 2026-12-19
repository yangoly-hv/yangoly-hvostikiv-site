import "server-only";

import { cache } from "react";

export type ExchangeRates = {
  /** Hryvnias for one US dollar. */
  USD: number;
  /** Hryvnias for one euro. */
  EUR: number;
  /** "live" when the NBU answered, "fallback" when the stored values were used. */
  source: "live" | "fallback";
};

const NBU_URL = "https://bank.gov.ua/NBUStatService/v1/statdirectory/exchange?json";

// Used only when the NBU is unreachable; every amount shown with them is marked "≈".
const FALLBACK_RATES: ExchangeRates = { USD: 42, EUR: 48.5, source: "fallback" };

const isRate = (value: unknown): value is number =>
  typeof value === "number" && Number.isFinite(value) && value > 1 && value < 1000;

export const parseNbuRates = (payload: unknown): ExchangeRates | null => {
  if (!Array.isArray(payload)) return null;
  const pick = (code: string) => {
    const row = payload.find(
      (item) => item && typeof item === "object" && (item as { cc?: unknown }).cc === code,
    ) as { rate?: unknown } | undefined;
    return isRate(row?.rate) ? row.rate : null;
  };
  const USD = pick("USD");
  const EUR = pick("EUR");
  return USD && EUR ? { USD, EUR, source: "live" } : null;
};

/**
 * Official NBU rates, cached for a day (the NBU publishes once a day).
 * Never throws: a fallback keeps the pages and the checkout working.
 */
export const getExchangeRates = cache(async (): Promise<ExchangeRates> => {
  try {
    const response = await fetch(NBU_URL, {
      next: { revalidate: 86400, tags: ["exchange-rates"] },
      signal: AbortSignal.timeout(4000),
    });
    if (!response.ok) return FALLBACK_RATES;
    return parseNbuRates(await response.json()) ?? FALLBACK_RATES;
  } catch {
    return FALLBACK_RATES;
  }
});

/** Whole hryvnias for an amount typed in another currency. */
export const toUah = (amount: number, currency: "UAH" | "USD" | "EUR", rates: ExchangeRates) =>
  currency === "UAH" ? amount : Math.round(amount * rates[currency]);
