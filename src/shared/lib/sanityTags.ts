export const sanityTags = {
  about: "about",
  blogList: "blog:list",
  collectionsList: "collections:list",
  donorsList: "donors:list",
  events: "events",
  performance: "performance",
  partnersList: "partners:list",
  reportsList: "reports:list",
  siteSettings: "siteSettings",
  sitemap: "sitemap",
  tailsList: "tails:list",
  volunteersList: "volunteers:list",
  giftsList: "gifts:list",
  giftsBoard: "gifts:board",
  giftReports: "gifts:reports",
  blogPost: (slug: string) => `blog:${slug}`,
  report: (slug: string) => `report:${slug}`,
  tail: (slug: string) => `tail:${slug}`,
} as const;

export const supportedSanityDocumentTypes = [
  "post",
  "tail",
  "reports",
  "donator",
  "volunteer",
  "collection",
  "perfomance",
  "partner",
  "aboutFoundation",
  "events",
  "siteSettings",
  "gift",
  "giftPurchase",
  "giftReport",
] as const;

export type SupportedSanityDocumentType =
  (typeof supportedSanityDocumentTypes)[number];

export const isSupportedSanityDocumentType = (
  value: string
): value is SupportedSanityDocumentType =>
  supportedSanityDocumentTypes.includes(value as SupportedSanityDocumentType);
