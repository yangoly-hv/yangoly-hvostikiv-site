import "server-only";

import { cache } from "react";

import type { AppLocale } from "@/shared/config/site";
import { sanityFetch } from "@/shared/lib/sanity.server";
import { imageUrlForSlot } from "@/shared/lib/sanityImage";
import { sanityTags } from "@/shared/lib/sanityTags";

import { isOnOrAfterToday, kyivToday } from "../model/kyivDate";
import { mapCollection } from "../model/mapCollection";
import type { CollectionDocument, CollectionViewModel } from "../model/types";
import { activeCollectionsQuery } from "./queries";

/**
 * Active fundraisers. Cached until a Sanity publish webhook or the daily
 * expiry cron (/api/cron/collections) revalidates `collections:list`.
 */
export const getActiveCollectionDocuments = cache(async () => {
  const today = kyivToday();
  const docs = await sanityFetch<CollectionDocument[]>(
    activeCollectionsQuery,
    { today },
    { tags: [sanityTags.collectionsList] },
  );
  // Guard again at render time in case the cached result predates midnight.
  return (docs ?? []).filter((doc) => isOnOrAfterToday(doc.endDate, today));
});

export const getActiveCollections = cache(
  async (locale: AppLocale): Promise<CollectionViewModel[]> => {
    const docs = await getActiveCollectionDocuments();
    return docs
      .map((doc) =>
        mapCollection(doc, locale, imageUrlForSlot(doc.image, "collectionCard") || null),
      )
      .filter((collection) => collection.title);
  },
);
