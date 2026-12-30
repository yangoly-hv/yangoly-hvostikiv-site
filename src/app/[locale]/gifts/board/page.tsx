import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";

import { Link } from "@/i18n/navigation";
import { recentBoard, topDonors } from "@/features/gifts/model/board";
import { getBoardEntries } from "@/features/gifts/server/data";
import BoardTabs, { type BoardLabels } from "@/features/gifts/ui/BoardTabs";
import { getSiteSettings } from "@/features/site/server/data";
import { getExchangeRates } from "@/shared/lib/exchangeRates.server";
import { getPageMetadata } from "@/shared/lib/metadata";
import type { PageParams } from "@/shared/types";

export async function generateMetadata({ params }: PageParams): Promise<Metadata> {
  const { locale } = await params;
  return getPageMetadata({ locale, key: "giftsBoard", path: "/gifts/board" });
}

export default async function GiftsBoardPage({ params }: PageParams) {
  const { locale } = await params;
  setRequestLocale(locale);

  const [settings, entries, rates, t, tGifts] = await Promise.all([
    getSiteSettings(),
    getBoardEntries(),
    getExchangeRates(),
    getTranslations({ locale, namespace: "Board" }),
    getTranslations({ locale, namespace: "Gifts" }),
  ]);
  if (!settings.showGiftsCatalog) notFound();

  // The threshold is set in dollars in the Studio and compared in hryvnias at today's NBU rate.
  const thresholdUah = Math.round(settings.boardThresholdUsd * rates.USD);
  const recent = recentBoard(entries, thresholdUah);
  const top = topDonors(entries, thresholdUah);
  const purchaseCounts = Object.fromEntries(top.map((donor) => [donor.name, t("purchases", { count: donor.purchases })]));
  const labels: BoardLabels = {
    recent: t("recent"),
    top: t("top"),
    bought: t.raw("bought") as string,
    anonymous: t("anonymous"),
    donorComment: t("donorComment"),
    reply: t("reply"),
    purchases: t.raw("purchases") as string,
    empty: t("empty"),
    toCatalog: t("toCatalog"),
  };

  return (
    <section className="pb-[calc(var(--section-y)/2)] pt-[40px] xl:pt-[72px]">
      <div className="site-container">
        <header className="mb-[var(--stack-lg)] flex flex-col gap-[var(--stack-sm)] lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-[760px]">
            <h1 className="section-title text-dark">{t("title")}</h1>
            <p className="mt-[var(--stack-sm)] text-[16px] leading-[150%] text-dark/75 lg:text-[18px]">
              {t("lede", { usd: settings.boardThresholdUsd })}
            </p>
          </div>
          <Link
            href="/gifts"
            className="inline-flex h-11 shrink-0 items-center self-start rounded-full bg-green px-5 text-[14px] font-bold uppercase text-white transition-[filter] hover:brightness-110 lg:self-auto"
          >
            {tGifts("title")}
          </Link>
        </header>
        <BoardTabs recent={recent} top={top} locale={locale} labels={labels} purchaseCounts={purchaseCounts} />
      </div>
    </section>
  );
}
