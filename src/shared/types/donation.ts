export const donationPurposes = ["foundation", "collection", "gift", "tail-one-time", "tail-guardianship"] as const;
export type DonationPurpose = (typeof donationPurposes)[number];

export const donationSchedules = ["oneTime", "monthly"] as const;
export type DonationSchedule = (typeof donationSchedules)[number];

/** Currencies a donor can type an amount in. The charge itself is always in UAH. */
export const donationCurrencies = ["UAH", "USD", "EUR"] as const;
export type DonationCurrency = (typeof donationCurrencies)[number];

export type DonationTarget = {
  purpose: DonationPurpose;
  targetId?: string;
  targetName?: string;
  amount?: number;
  amountCollected?: number;
};
