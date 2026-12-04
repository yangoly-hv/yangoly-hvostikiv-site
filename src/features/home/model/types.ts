import type { SanityImage } from "@/shared/types/sanity.types";
import type { PortableTextContentBlock } from "@/shared/types/content.types";

export type ContentBlock = PortableTextContentBlock;

export type Performance = {
  tailsCount: number;
  feedCount: number;
  vaccinesCount: number;
  treatmentsCount: number;
};

export type TopDonor = {
  _id: string;
  kind: "person" | "company";
  name: string;
  amount: number;
  image?: SanityImage | null;
  instagramUrl?: string | null;
  telegramUrl?: string | null;
  websiteUrl?: string | null;
};

export type Volunteer = {
  _id: string;
  name: string;
  description: string;
  contribution?: string | null;
  photo?: SanityImage | null;
  instagramUrl?: string | null;
  telegramUrl?: string | null;
  facebookUrl?: string | null;
};

export type AboutFoundation = {
  title: string;
  description: ContentBlock[];
  imagesDesktop: string[];
  imagesMobile: string[];
};
