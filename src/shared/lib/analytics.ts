/**
 * Site-wide conversion events. They go to the GTM dataLayer (GA4 picks them up
 * through GTM triggers on the event names) and to Microsoft Clarity as custom
 * events, so a session recording can be filtered by funnel step.
 */

export type DonationEventParams = {
  value: number;
  currency: string;
  purpose?: string;
  name?: string;
  schedule?: "oneTime" | "monthly";
  transactionId?: string;
};

type ClarityFunction = (...args: unknown[]) => void;

declare global {
  interface Window {
    dataLayer?: Record<string, unknown>[];
    clarity?: ClarityFunction;
  }
}

const PAID_DEDUP_PREFIX = "donation-paid:";

const clarity = (...args: unknown[]) => {
  try {
    window.clarity?.(...args);
  } catch {
    // Clarity must never break a donation.
  }
};

export const pushDataLayer = (event: string, params: Record<string, unknown> = {}) => {
  if (typeof window === "undefined") return;
  window.dataLayer = window.dataLayer || [];
  window.dataLayer.push({ event, ...params });
};

const toParams = ({ value, currency, purpose, name, schedule, transactionId }: DonationEventParams) => ({
  value,
  currency,
  ...(purpose ? { donation_purpose: purpose } : {}),
  ...(name ? { donation_target: name } : {}),
  ...(schedule ? { donation_schedule: schedule } : {}),
  ...(transactionId ? { transaction_id: transactionId } : {}),
});

/** The donor pressed the pay button and is about to leave for WayForPay. */
export const trackDonationStarted = (params: DonationEventParams) => {
  pushDataLayer("donation_started", toParams(params));
  clarity("event", "donation_started");
  if (params.purpose) clarity("set", "donation_purpose", params.purpose);
};

/** WayForPay confirmed the payment. Sent once per order reference. */
export const trackDonationPaid = (params: DonationEventParams & { transactionId: string }) => {
  if (typeof window === "undefined") return false;
  const key = `${PAID_DEDUP_PREFIX}${params.transactionId}`;
  try {
    if (window.localStorage.getItem(key)) return false;
    window.localStorage.setItem(key, "1");
  } catch {
    // Private mode: still send once for this page view.
  }
  pushDataLayer("donation_paid", toParams(params));
  clarity("event", "donation_paid");
  clarity("upgrade", "donation_paid");
  return true;
};

/** A named funnel step (opened the catalog, opened a gift, opened the donor form). */
export const trackFunnelStep = (step: string, params: Record<string, unknown> = {}) => {
  pushDataLayer(step, params);
  clarity("event", step);
};
