import type { PortableTextContentBlock } from "@/shared/types/content.types";
import type { SanityImage } from "@/shared/types/sanity.types";

type Localized<T> = Partial<Record<"uk" | "en", T>>;

/** Raw `collection` document as returned by activeCollectionsQuery. */
export type CollectionDocument = {
  _id: string;
  slug?: string | null;
  title?: Localized<string> | null;
  description?: Localized<PortableTextContentBlock[]> | null;
  image?: (SanityImage & { alt?: string }) | null;
  amount?: number | null;
  amountCollected?: number | null;
  /** Paid on the site through WayForPay; added on top of a live Monobank jar balance. */
  amountCollectedOnSite?: number | null;
  monobankJarUrl?: string | null;
  monobankLongJarId?: string | null;
  endDate?: string | null;
};

export type CollectionViewModel = {
  id: string;
  /** Anchor on /fundraisers; falls back to the document id. */
  anchor: string;
  title: string;
  /** First paragraph, used on the home page card. */
  summary: string;
  description: PortableTextContentBlock[];
  imageUrl: string | null;
  imageAlt: string;
  /** Goal from Sanity; the Monobank jar goal replaces it when it is set. */
  goal: number | null;
  /** Collected amount from Sanity (WayForPay/manual) when there is no live jar. */
  collected: number;
  /** Paid on the site through WayForPay (part of `collected`). */
  collectedOnSite: number;
  jarUrl: string | null;
  longJarId: string | null;
  /** YYYY-MM-DD, last day the fundraiser is shown. */
  endDate: string | null;
};

export type JarProgress = {
  balanceUah: number;
  goalUah: number | null;
  /** Public send.monobank.ua link resolved from the jar. */
  jarUrl?: string;
};
