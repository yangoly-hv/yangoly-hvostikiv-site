import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";

import { Link } from "@/i18n/navigation";
import { toApproxUsd } from "@/features/gifts/model/sort";
import { getGift, getGiftPurchases } from "@/features/gifts/server/data";
import GiftBuyButton from "@/modules/Gifts/GiftBuyButton";
import { formatUah, formatUsd } from "@/features/gifts/ui/format";
import { getSiteSettings } from "@/features/site/server/data";
import SafeImage from "@/shared/components/SafeImage/SafeImage";
import { getExchangeRates } from "@/shared/lib/exchangeRates.server";
import { getPageMetadata } from "@/shared/lib/metadata";
import { truncateDescription } from "@/shared/lib/seo";
import type { PageParams } from "@/shared/types";

export const dynamicParams = true;

export function generateStaticParams() {
  // Gift pages render on first visit and stay cached until a Studio publish.
  return [];
}

export async function generateMetadata({ params }: PageParams<{ slug: string }>): Promise<Metadata> {
  const { locale, slug } = await params;
  const gift = slug ? await getGift(slug, locale) : null;
  if (!gift) return getPageMetadata({ locale, key: "gifts", path: "/gifts" });
  const base = await getPageMetadata({ locale, key: "gifts", path: `/gifts/${gift.slug}`, image: gift.mainImageUrl ?? undefined });
  return {
    ...base,
    title: gift.title,
    description: truncateDescription(gift.shortDescription || gift.why || base.description?.toString() || ""),
  };
}

export default async function GiftPage({ params }: PageParams<{ slug: string }>) {
  const { locale, slug } = await params;
  setRequestLocale(locale);
  if (!slug) notFound();

  const [settings, gift, t, rates] = await Promise.all([
    getSiteSettings(),
    getGift(slug, locale),
    getTranslations({ locale, namespace: "Gifts" }),
    getExchangeRates(),
  ]);
  if (!settings.showGiftsCatalog || !gift) notFound();
  const purchases = await getGiftPurchases(gift.id);

  return (
    <section className="pb-[calc(var(--section-y)/2)] pt-[40px] xl:pt-[72px]">
      <div className="site-container">
        <Link href="/gifts" className="mb-[var(--stack-md)] inline-flex items-center gap-2 text-[14px] font-semibold text-green hover:underline">
          <span aria-hidden="true">←</span> {t("back")}
        </Link>

        <div className="grid gap-[var(--stack-lg)] lg:grid-cols-12 lg:gap-8">
          <div className="card-surface relative aspect-[4/3] overflow-hidden bg-orange-bg lg:col-span-7">
            {gift.mainImageUrl ? (
              <SafeImage src={gift.mainImageUrl} alt={gift.imageAlt} fill unoptimized priority sizes="(min-width: 1024px) 58vw, 100vw" className="object-cover" />
            ) : (
              <svg aria-hidden="true" viewBox="0 0 64 64" className="absolute left-1/2 top-1/2 h-24 w-24 -translate-x-1/2 -translate-y-1/2 text-green/25" fill="currentColor">
                <ellipse cx="18" cy="24" rx="6" ry="8" />
                <ellipse cx="32" cy="17" rx="6" ry="8" />
                <ellipse cx="46" cy="24" rx="6" ry="8" />
                <path d="M32 30c-9 0-17 10-17 17 0 5 4 7 8 7 4 0 6-2 9-2s5 2 9 2c4 0 8-2 8-7 0-7-8-17-17-17z" />
              </svg>
            )}
          </div>

          <div className="flex flex-col gap-[var(--stack-md)] lg:col-span-5">
            <div className="flex flex-col gap-[var(--stack-sm)]">
              {gift.isUrgent ? (
                <span className="self-start rounded-full bg-orange-bright px-3 py-1 text-[12px] font-bold uppercase text-dark">{t("urgent")}</span>
              ) : null}
              <h1 className="font-arial text-[26px] uppercase leading-[120%] text-dark [overflow-wrap:anywhere] lg:text-[34px]">{gift.title}</h1>
              {gift.recipient ? <p className="text-[15px] text-dark/65">{t("forWhom", { recipient: gift.recipient })}</p> : null}
            </div>

            <div className="card-surface flex items-center justify-between gap-4 p-5">
              {gift.priceUah ? (
                <p>
                  <span className="numeric-font block font-arial text-[26px] text-dark">{formatUah(gift.priceUah, locale)}</span>
                  <span className="text-[14px] text-dark/55">≈ {formatUsd(toApproxUsd(gift.priceUah, rates.USD))}</span>
                </p>
              ) : (
                <p className="text-[17px] font-semibold text-dark">
                  {t("anyAmount")}
                  <span className="block text-[14px] font-normal text-dark/55">{t("from", { amount: formatUah(gift.minAmountUah, locale) })}</span>
                </p>
              )}
              <GiftBuyButton gift={gift} locale={locale} boardThresholdUsd={settings.boardThresholdUsd} className="h-12 px-7" />
            </div>

            <p className="text-[14px] leading-[150%] text-dark/60">{t("boardHint", { usd: settings.boardThresholdUsd })}</p>

            {gift.why ? (
              <div className="flex flex-col gap-[var(--stack-sm)]">
                <h2 className="font-arial text-[18px] uppercase text-dark">{t("why")}</h2>
                <p className="whitespace-pre-line text-[16px] leading-[160%] text-dark/80">{gift.why}</p>
              </div>
            ) : null}
          </div>
        </div>

        {purchases.length ? (
          <div className="mt-[var(--section-y)]">
            <h2 className="mb-[var(--stack-md)] font-arial text-[20px] uppercase text-dark">{t("recent")}</h2>
            <ul className="grid gap-[var(--stack-md)] sm:grid-cols-2 lg:grid-cols-4">
              {purchases.map((purchase) => (
                <li key={purchase.id} className="card-surface flex flex-col gap-2 p-5">
                  <p className="font-bold text-dark">{purchase.donorName ?? "♥"}</p>
                  <p className="numeric-font font-arial text-[15px] text-dark/80">{formatUah(purchase.amountUah, locale)}</p>
                  {purchase.comment ? <p className="text-[14px] leading-[150%] text-dark/70 [overflow-wrap:anywhere]">«{purchase.comment}»</p> : null}
                </li>
              ))}
            </ul>
          </div>
        ) : null}
      </div>
    </section>
  );
}
