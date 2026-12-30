import "server-only";

import { cache } from "react";

import type { AppLocale } from "@/shared/config/site";
import { sanityFetch } from "@/shared/lib/sanity.server";
import { imageUrlForSlot } from "@/shared/lib/sanityImage";
import { sanityTags } from "@/shared/lib/sanityTags";
import type { SanityImage } from "@/shared/types/sanity.types";

import { giftCategories, type BoardEntry, type Gift, type GiftCategory, type GiftDocument, type GiftPurchaseDocument } from "../model/types";
import {
  activeGiftsQuery,
  confirmedPurchasesQuery,
  giftBySlugQuery,
  giftPurchasesForGiftQuery,
  giftReportsQuery,
} from "./queries";

const pick = (value: Partial<Record<AppLocale, string>> | null | undefined, locale: AppLocale) =>
  value?.[locale]?.trim() || value?.uk?.trim() || "";

const positive = (value: unknown) => (typeof value === "number" && Number.isFinite(value) && value > 0 ? value : null);

export const mapGift = (doc: GiftDocument, locale: AppLocale, index: number): Gift | null => {
  const title = pick(doc.title, locale);
  const priceUah = positive(doc.priceUah);
  const allowCustomAmount = doc.allowCustomAmount === true;
  if (!title || !doc.slug || (!priceUah && !allowCustomAmount)) return null;
  const category = (giftCategories as readonly string[]).includes(doc.category ?? "")
    ? (doc.category as GiftCategory)
    : null;
  return {
    id: doc._id,
    slug: doc.slug,
    title,
    category,
    priceUah: allowCustomAmount ? null : priceUah,
    allowCustomAmount,
    minAmountUah: positive(doc.minAmountUah) ?? 1,
    imageUrl: imageUrlForSlot(doc.image, "giftCard") || null,
    imageAlt: doc.image?.alt?.trim() || title,
    shortDescription: pick(doc.shortDescription, locale),
    why: pick(doc.why, locale),
    recipient: pick(doc.recipient, locale),
    isUrgent: doc.isUrgent === true,
    rank: typeof doc.sortOrder === "number" ? doc.sortOrder : 999 + index,
  };
};

const getGiftDocuments = cache(() =>
  sanityFetch<GiftDocument[]>(activeGiftsQuery, {}, { tags: [sanityTags.giftsList] }),
);

export const getGifts = cache(async (locale: AppLocale): Promise<Gift[]> =>
  ((await getGiftDocuments()) ?? [])
    .map((doc, index) => mapGift(doc, locale, index))
    .filter((gift): gift is Gift => gift !== null),
);

export const getGift = cache(async (slug: string, locale: AppLocale) => {
  const doc = await sanityFetch<GiftDocument | null>(giftBySlugQuery, { slug }, { tags: [sanityTags.giftsList] });
  if (!doc) return null;
  const gift = mapGift(doc, locale, 0);
  if (!gift) return null;
  return { ...gift, mainImageUrl: imageUrlForSlot(doc.image, "giftMain") || gift.imageUrl };
});

const photoUrl = (image: SanityImage | null | undefined, slot: "boardPhoto" | "donorAvatar") =>
  imageUrlForSlot(image ?? null, slot) || null;

export const mapPurchase = (doc: GiftPurchaseDocument): BoardEntry | null => {
  const amountUah = positive(doc.amountUah);
  if (!amountUah || !doc.giftTitle) return null;
  return {
    id: doc._id,
    giftTitle: doc.giftTitle,
    giftSlug: doc.giftSlug ?? null,
    quantity: positive(doc.quantity) ?? 1,
    amountUah,
    donorName: doc.isAnonymous ? null : doc.donorName?.trim() || null,
    comment: doc.comment?.trim() ?? "",
    shelterReply: doc.shelterReply?.trim() ?? "",
    donorPhotoUrl: doc.isAnonymous ? null : photoUrl(doc.donorPhoto, "donorAvatar"),
    reportPhotoUrl: photoUrl(doc.reportPhotos?.[0], "boardPhoto"),
    date: doc.confirmedAt ?? doc.paidAt ?? "",
  };
};

export const getBoardEntries = cache(async (): Promise<BoardEntry[]> =>
  ((await sanityFetch<GiftPurchaseDocument[]>(confirmedPurchasesQuery, {}, { tags: [sanityTags.giftsBoard] })) ?? [])
    .map(mapPurchase)
    .filter((entry): entry is BoardEntry => entry !== null),
);

export const getGiftPurchases = cache(async (giftId: string): Promise<BoardEntry[]> =>
  ((await sanityFetch<GiftPurchaseDocument[]>(giftPurchasesForGiftQuery, { giftId }, { tags: [sanityTags.giftsBoard] })) ?? [])
    .map(mapPurchase)
    .filter((entry): entry is BoardEntry => entry !== null),
);

export type GiftReport = {
  id: string;
  slug: string;
  periodStart: string;
  periodEnd: string;
  items: { giftTitle: string; count: number; amountUah: number }[];
  catalogUah: number;
  donationsUah: number;
  purchasesCount: number;
  paymentsCount: number;
  photoUrls: string[];
  note: string;
};

type GiftReportDocument = {
  _id: string;
  slug?: string | null;
  periodStart?: string | null;
  periodEnd?: string | null;
  items?: { giftTitle?: string; count?: number; amountUah?: number }[] | null;
  catalogUah?: number | null;
  donationsUah?: number | null;
  purchasesCount?: number | null;
  paymentsCount?: number | null;
  photos?: SanityImage[] | null;
  note?: string | null;
};

const mapReport = (doc: GiftReportDocument): GiftReport | null => {
  if (!doc.slug || !doc.periodStart || !doc.periodEnd) return null;
  return {
    id: doc._id,
    slug: doc.slug,
    periodStart: doc.periodStart,
    periodEnd: doc.periodEnd,
    items: (doc.items ?? [])
      .filter((item) => item.giftTitle)
      .map((item) => ({ giftTitle: item.giftTitle!, count: item.count ?? 0, amountUah: item.amountUah ?? 0 })),
    catalogUah: doc.catalogUah ?? 0,
    donationsUah: doc.donationsUah ?? 0,
    purchasesCount: doc.purchasesCount ?? 0,
    paymentsCount: doc.paymentsCount ?? 0,
    photoUrls: (doc.photos ?? []).map((photo) => imageUrlForSlot(photo, "reportSlider")).filter(Boolean),
    note: doc.note?.trim() ?? "",
  };
};

export const getGiftReports = cache(async (): Promise<GiftReport[]> =>
  ((await sanityFetch<GiftReportDocument[]>(giftReportsQuery, {}, { tags: [sanityTags.giftReports] })) ?? [])
    .map(mapReport)
    .filter((report): report is GiftReport => report !== null),
);

