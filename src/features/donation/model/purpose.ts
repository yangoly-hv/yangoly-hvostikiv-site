export {
  donationCurrencies,
  donationPurposes,
  donationSchedules,
  type DonationCurrency,
  type DonationPurpose,
  type DonationSchedule,
  type DonationTarget,
} from "@/shared/types/donation";

/** Purposes that need a target document (a tail, a fundraiser or a gift). */
export const purposesWithTarget = ["collection", "gift", "tail-one-time", "tail-guardianship"] as const;

/** Purposes a donor may make monthly. */
export const monthlyPurposes = ["foundation", "tail-guardianship"] as const;
