import type { SanityImage } from "@/shared/types/sanity.types";

type Localized<T> = Partial<Record<"uk" | "en", T>>;

export const giftCategories = ["food", "treatment", "enclosures", "care"] as const;
export type GiftCategory = (typeof giftCategories)[number];

export const giftSorts = ["needed", "cheap", "expensive"] as const;
export type GiftSort = (typeof giftSorts)[number];

export type GiftDocument = {
  _id: string;
  slug?: string | null;
  title?: Localized<string> | null;
  category?: string | null;
  priceUah?: number | null;
  allowCustomAmount?: boolean | null;
  minAmountUah?: number | null;
  image?: (SanityImage & { alt?: string }) | null;
  shortDescription?: Localized<string> | null;
  why?: Localized<string> | null;
  recipient?: Localized<string> | null;
  isUrgent?: boolean | null;
  sortOrder?: number | null;
  _createdAt?: string;
};

export type Gift = {
  id: string;
  slug: string;
  title: string;
  category: GiftCategory | null;
  /** Fixed price in hryvnias; null for an "other amount" gift. */
  priceUah: number | null;
  allowCustomAmount: boolean;
  minAmountUah: number;
  imageUrl: string | null;
  imageAlt: string;
  shortDescription: string;
  why: string;
  recipient: string;
  isUrgent: boolean;
  /** Position in "most needed" order (lower first). */
  rank: number;
};

export type GiftPurchaseDocument = {
  _id: string;
  giftTitle?: string | null;
  giftSlug?: string | null;
  quantity?: number | null;
  amountUah?: number | null;
  donorName?: string | null;
  isAnonymous?: boolean | null;
  comment?: string | null;
  shelterReply?: string | null;
  donorPhoto?: SanityImage | null;
  reportPhotos?: SanityImage[] | null;
  paidAt?: string | null;
  confirmedAt?: string | null;
};

export type BoardEntry = {
  id: string;
  giftTitle: string;
  giftSlug: string | null;
  quantity: number;
  amountUah: number;
  donorName: string | null;
  comment: string;
  shelterReply: string;
  donorPhotoUrl: string | null;
  reportPhotoUrl: string | null;
  date: string;
};

export type TopDonor = {
  name: string;
  totalUah: number;
  purchases: number;
  photoUrl: string | null;
  lastDate: string;
};
