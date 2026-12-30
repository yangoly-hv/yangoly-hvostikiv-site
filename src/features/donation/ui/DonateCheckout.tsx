"use client";

import { Suspense } from "react";
import { useSearchParams } from "next/navigation";

import type { DonationCurrency } from "../model/purpose";
import { donationPresets, parseAmountParam } from "../model/presets";
import CheckoutForm, { type CheckoutRates } from "./CheckoutForm";

type Props = { currencies: DonationCurrency[]; rates: CheckoutRates; targetName: string };

function WithPrefill({ currencies, rates, targetName }: Props) {
  const amount = parseAmountParam(useSearchParams().get("amount"));
  return (
    <CheckoutForm
      key={amount ?? "default"}
      purpose="foundation"
      targetName={targetName}
      rates={rates}
      mode={{ kind: "amount", presets: donationPresets, currencies, allowMonthly: true, initialAmount: amount }}
    />
  );
}

/** The foundation donation form; ?amount= from the hero chips preselects a sum. */
export default function DonateCheckout(props: Props) {
  return (
    <Suspense
      fallback={
        <CheckoutForm
          purpose="foundation"
          targetName={props.targetName}
          rates={props.rates}
          mode={{ kind: "amount", presets: donationPresets, currencies: props.currencies, allowMonthly: true }}
        />
      }
    >
      <WithPrefill {...props} />
    </Suspense>
  );
}
