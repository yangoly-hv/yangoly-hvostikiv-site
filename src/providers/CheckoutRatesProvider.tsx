"use client";

import { createContext, useContext, type ReactNode } from "react";

import type { CheckoutRates } from "@/features/donation/ui/CheckoutForm";

const fallback: CheckoutRates = { USD: 42, EUR: 48.5 };
const CheckoutRatesContext = createContext<CheckoutRates>(fallback);

/** NBU rates for the "≈ $" hints and foreign-currency donations. */
export function CheckoutRatesProvider({ rates, children }: { rates: CheckoutRates; children: ReactNode }) {
  return <CheckoutRatesContext.Provider value={rates}>{children}</CheckoutRatesContext.Provider>;
}

export const useCheckoutRates = () => useContext(CheckoutRatesContext);
