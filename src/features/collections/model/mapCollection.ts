import type { AppLocale } from "@/shared/config/site";
import { parseMonobankJarUrl } from "@/shared/lib/monobankJarUrl";
import type { PortableTextContentBlock } from "@/shared/types/content.types";

import type { CollectionDocument, CollectionViewModel } from "./types";

const toAmount = (value: unknown): number | null => {
  const amount = typeof value === "number" ? value : Number(value);
  return Number.isFinite(amount) && amount >= 0 ? amount : null;
};

/** Studio stores a bare longJarId (validated there); anything else means no live jar. */
const toLongJarId = (value: string | null | undefined) => {
  const trimmed = value?.trim() ?? "";
  return /^[A-Za-z0-9_-]{8,64}$/.test(trimmed) ? trimmed : null;
};

const blockText = (block: PortableTextContentBlock | undefined) =>
  (block?.children ?? [])
    .map((child) => child.text ?? "")
    .join("")
    .trim();

const SUMMARY_MIN_LENGTH = 180;

/** Opening paragraphs of the description, enough for a short home-page teaser. */
export const firstParagraph = (blocks: PortableTextContentBlock[]) => {
  const parts: string[] = [];
  for (const block of blocks) {
    if (block._type && block._type !== "block") continue;
    const text = blockText(block);
    if (!text) continue;
    parts.push(text);
    if (parts.join(" ").length >= SUMMARY_MIN_LENGTH) break;
  }
  return parts.join(" ");
};

export const mapCollection = (
  doc: CollectionDocument,
  locale: AppLocale,
  imageUrl: string | null,
): CollectionViewModel => {
  const title = doc.title?.[locale]?.trim() || doc.title?.uk?.trim() || "";
  const localizedDescription = doc.description?.[locale];
  const description =
    localizedDescription && localizedDescription.length > 0
      ? localizedDescription
      : (doc.description?.uk ?? []);
  const longJarId = toLongJarId(doc.monobankLongJarId);

  return {
    id: doc._id,
    anchor: doc.slug?.trim() || doc._id,
    title,
    summary: firstParagraph(description),
    description,
    imageUrl,
    imageAlt: doc.image?.alt?.trim() || title,
    goal: toAmount(doc.amount),
    collected: toAmount(doc.amountCollected) ?? 0,
    collectedOnSite: toAmount(doc.amountCollectedOnSite) ?? 0,
    jarUrl: parseMonobankJarUrl(doc.monobankJarUrl),
    longJarId,
    endDate: doc.endDate ?? null,
  };
};
