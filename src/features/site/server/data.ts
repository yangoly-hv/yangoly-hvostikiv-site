import "server-only";

import { cache } from "react";
import { sanityFetch } from "@/shared/lib/sanity.server";
import { sanityTags } from "@/shared/lib/sanityTags";
import { parseMonobankJarUrl } from "@/shared/lib/monobankJarUrl";
import {
  filterSocialLinks,
  type SiteSettingsSocialFields,
  type SocialLink,
} from "@/shared/lib/socialLinks";
import { parseShowTopDonors } from "../model/showTopDonors";
import { parseRequisites, type Requisites, type RequisitesFields } from "../model/requisites";

const isCatalogPreview = () =>
  process.env.NODE_ENV === "development" || process.env.VERCEL_ENV === "preview";

type SiteSettingsFields = SiteSettingsSocialFields & {
  monobankJarUrl?: string | null;
  showTopDonors?: boolean | null;
  showGiftsCatalog?: boolean | null;
  boardThresholdUsd?: number | null;
  requisites?: RequisitesFields | null;
};

type SiteSettings = {
  socials: SocialLink[];
  oneTimeDonationJarUrl: string | null;
  showTopDonors: boolean;
  showGiftsCatalog: boolean;
  boardThresholdUsd: number;
  requisites: Requisites;
};

const siteSettingsQuery = `
  *[_type == "siteSettings" && _id == "siteSettings"][0]{
    instagram,
    facebook,
    twitter,
    telegram,
    youtube,
    monobankJarUrl,
    showTopDonors,
    showGiftsCatalog,
    boardThresholdUsd,
    requisites
  }
`;

export const getSiteSettings = cache(async (): Promise<SiteSettings> => {
  const settings = await sanityFetch<SiteSettingsFields | null>(
    siteSettingsQuery,
    {},
    { tags: [sanityTags.siteSettings] }
  );

  return {
    socials: filterSocialLinks(settings),
    oneTimeDonationJarUrl: parseMonobankJarUrl(settings?.monobankJarUrl),
    showTopDonors: parseShowTopDonors(settings?.showTopDonors),
    // Off until the fund publishes its catalog; previews and local dev always show it.
    showGiftsCatalog: settings?.showGiftsCatalog === true || isCatalogPreview(),
    boardThresholdUsd:
      typeof settings?.boardThresholdUsd === "number" && settings.boardThresholdUsd > 0
        ? settings.boardThresholdUsd
        : 100,
    requisites: parseRequisites(settings?.requisites),
  };
});

export const getRequisites = cache(async (): Promise<Requisites> => (await getSiteSettings()).requisites);

export const getSocialLinks = cache(async (): Promise<SocialLink[]> => {
  const { socials } = await getSiteSettings();
  return socials;
});

export const getOneTimeDonationJarUrl = cache(async (): Promise<string | null> => {
  const { oneTimeDonationJarUrl } = await getSiteSettings();
  return oneTimeDonationJarUrl;
});

export const getShowTopDonors = cache(async (): Promise<boolean> => {
  const { showTopDonors } = await getSiteSettings();
  return showTopDonors;
});
