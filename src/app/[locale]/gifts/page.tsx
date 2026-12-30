import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";

import { Link } from "@/i18n/navigation";
import { getGifts } from "@/features/gifts/server/data";
import GiftCatalog from "@/modules/Gifts/GiftCatalog";
import { getSiteSettings } from "@/features/site/server/data";
import JsonLd from "@/shared/components/JsonLd";
import { getPageMetadata } from "@/shared/lib/metadata";
import { getItemListSchema } from "@/shared/lib/structuredData";
import type { PageParams } from "@/shared/types";

export async function generateMetadata({ params }: PageParams): Promise<Metadata> {
  const { locale } = await params;
  return getPageMetadata({ locale, key: "gifts", path: "/gifts" });
}

export default async function GiftsPage({ params }: PageParams) {
  const { locale } = await params;
  setRequestLocale(locale);

  const [settings, gifts, t] = await Promise.all([
    getSiteSettings(),
    getGifts(locale),
    getTranslations({ locale, namespace: "Gifts" }),
  ]);
  if (!settings.showGiftsCatalog) notFound();

  return (
    <section className="pb-[calc(var(--section-y)/2)] pt-[40px] xl:pt-[72px]">
      <JsonLd
        data={getItemListSchema({
          locale,
          path: "/gifts",
          name: t("title"),
          items: gifts.map((gift) => ({ name: gift.title, path: `/gifts/${gift.slug}`, image: gift.imageUrl ?? undefined })),
        })}
      />
      <div className="site-container">
        <header className="mb-[var(--stack-lg)] flex flex-col gap-[var(--stack-sm)] lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-[760px]">
            <h1 className="section-title text-dark">{t("title")}</h1>
            <p className="mt-[var(--stack-sm)] text-[16px] leading-[150%] text-dark/75 lg:text-[18px]">{t("lede")}</p>
          </div>
          <Link
            href="/gifts/board"
            className="inline-flex h-11 shrink-0 items-center self-start rounded-full border border-green px-5 text-[14px] font-bold uppercase text-green transition-colors hover:bg-green hover:text-white lg:self-auto"
          >
            {t("boardLink")}
          </Link>
        </header>

        {gifts.length ? (
          <GiftCatalog gifts={gifts} locale={locale} boardThresholdUsd={settings.boardThresholdUsd} />
        ) : (
          <p className="card-surface px-6 py-12 text-center text-[16px] text-dark/70">{t("empty")}</p>
        )}
      </div>
    </section>
  );
}
