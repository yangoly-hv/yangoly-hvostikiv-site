import * as z from "zod/mini";

import { donationCurrencies, donationPurposes, donationSchedules, purposesWithTarget } from "./purpose";

export const donationAmountSchema = z
  .number("Enter a valid amount")
  .check(
    z.refine(
      (value) =>
        Number.isFinite(value) &&
        value >= 1 &&
        value <= 1_000_000 &&
        Math.round(value * 100) === value * 100,
      "Amount must be between 1 and 1,000,000 with no more than two decimal places",
    ),
  );

export const donationDraftSchema = z.object({
  amount: donationAmountSchema,
  fullName: z.pipe(
    z.optional(z.string()),
    z.pipe(
      z.transform<string | undefined, string>((value) => (value ?? "").trim()),
      z.string().check(z.maxLength(120)),
    ),
  ),
  isAnonymous: z.pipe(
    z.optional(z.boolean()),
    z.transform<boolean | undefined, boolean>((value) => value ?? false),
  ),
  comment: z.pipe(
    z.optional(z.string()),
    z.pipe(
      z.transform<string | undefined, string>((value) => (value ?? "").trim()),
      z.string().check(z.maxLength(500)),
    ),
  ),
  isAgreed: z.pipe(
    z.optional(z.boolean()),
    z.transform<boolean | undefined, boolean>((value) => value ?? false),
  ),
  donationSchedule: z.pipe(
    z.optional(z.enum(donationSchedules)),
    z.transform((value) => value ?? "oneTime"),
  ),
  isRecurringAgreed: z.pipe(
    z.optional(z.boolean()),
    z.transform<boolean | undefined, boolean>((value) => value ?? false),
  ),
});

export const createDonationFormSchema = () =>
  donationDraftSchema.check(
    z.refine(
      (values) => values.isAgreed,
      "Agreement is required",
    ),
    z.refine(
      (values) => values.donationSchedule !== "monthly" || values.isRecurringAgreed,
      "Recurring payment agreement is required",
    ),
  );

const optionalTrimmed = (max: number) =>
  z.pipe(
    z.optional(z.string()),
    z.pipe(
      z.transform<string | undefined, string | undefined>((value) => value?.trim() || undefined),
      z.optional(z.string().check(z.maxLength(max))),
    ),
  );

export const donorEmailSchema = z.pipe(
  z.optional(z.string()),
  z.pipe(
    z.transform<string | undefined, string | undefined>((value) => value?.trim().toLowerCase() || undefined),
    z.optional(
      z.string().check(
        z.maxLength(254),
        z.refine((value) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value), "Enter a valid email"),
      ),
    ),
  ),
);

/** A Sanity image asset id created by /api/donor-photo. */
export const donorPhotoAssetIdSchema = z.optional(
  z.string().check(z.regex(/^image-[a-f0-9]{20,64}-\d{1,5}x\d{1,5}-(jpg|png|webp)$/)),
);

export const createCheckoutRequestSchema = z.extend(donationDraftSchema, {
  donationPurpose: z.enum(donationPurposes),
  donationTargetId: optionalTrimmed(128),
  donationItemDescription: optionalTrimmed(200),
  email: donorEmailSchema,
  donorPhotoAssetId: donorPhotoAssetIdSchema,
  currency: z.pipe(
    z.optional(z.enum(donationCurrencies)),
    z.transform((value) => value ?? "UAH"),
  ),
  quantity: z.pipe(
    z.optional(z.number().check(z.refine((value) => Number.isInteger(value) && value >= 1 && value <= 50))),
    z.transform((value) => value ?? 1),
  ),
  returnPath: z.optional(z.string()),
}).check(
  z.refine(
    (values) => values.isAgreed,
    "Agreement is required",
  ),
  z.refine(
    (values) =>
      !(purposesWithTarget as readonly string[]).includes(values.donationPurpose) ||
      Boolean(values.donationTargetId),
    "A donation target is required for this purpose",
  ),
  z.refine(
    (values) => {
      if (values.donationPurpose === "tail-guardianship") {
        return values.donationSchedule === "monthly";
      }
      if (values.donationPurpose === "foundation") return true;
      return values.donationSchedule === "oneTime";
    },
    "The donation schedule is not supported for this purpose",
  ),
  z.refine(
    (values) => values.donationSchedule !== "monthly" || values.isRecurringAgreed,
    "Recurring payment agreement is required",
  ),
  z.refine(
    (values) => values.currency === "UAH" || values.donationPurpose === "foundation" || values.donationPurpose === "collection",
    "Only foundation and fundraiser amounts can be typed in a foreign currency",
  ),
);

export type DonationFormValues = z.input<typeof donationDraftSchema>;
export type CreateCheckoutRequest = z.output<typeof createCheckoutRequestSchema>;
