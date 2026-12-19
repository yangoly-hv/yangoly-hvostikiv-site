import { getTranslations } from "next-intl/server";

import { Link } from "@/i18n/navigation";
import { getSiteSettings } from "@/features/site/server/data";
import type { AppLocale } from "@/shared/config/site";

import { sortGifts } from "@/features/gifts/model/sort";
import { getGifts } from "@/features/gifts/server/data";
import GiftCard from "./GiftCard";

/** Home-page teaser: the four most needed gifts and a link to the catalog. */
export default async function GiftsHomeSection({ locale }: { locale: AppLocale }) {
  const [settings, gifts, t] = await Promise.all([
    getSiteSettings(),
    getGifts(locale),
    getTranslations({ locale, namespace: "Gifts" }),
  ]);
  if (!settings.showGiftsCatalog || gifts.length === 0) return null;
  const top = sortGifts(gifts.filter((gift) => gift.priceUah), "needed").slice(0, 4);

  return (
    <section id="gifts" className="section-y scroll-mt-[96px]" data-testid="home-gifts">
      <div className="site-container">
        <div className="mb-[var(--stack-lg)] flex flex-col gap-[var(--stack-sm)] lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-[760px]">
            <h2 className="section-title text-dark">{t("homeTitle")}</h2>
            <p className="mt-[var(--stack-sm)] text-[16px] leading-[150%] text-dark/75 lg:text-[18px]">{t("homeLede")}</p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link
              href="/gifts"
              className="inline-flex h-11 items-center rounded-full bg-green px-6 text-[14px] font-bold uppercase text-white transition-[filter] hover:brightness-110"
            >
              {t("homeAll")}
            </Link>
            <Link
              href="/gifts/board"
              className="inline-flex h-11 items-center rounded-full border border-green px-6 text-[14px] font-bold uppercase text-green transition-colors hover:bg-green hover:text-white"
            >
              {t("boardLink")}
            </Link>
          </div>
        </div>
        <ul className="grid gap-[var(--stack-md)] sm:grid-cols-2 xl:grid-cols-4">
          {top.map((gift) => (
            <li key={gift.id}>
              <GiftCard gift={gift} locale={locale} boardThresholdUsd={settings.boardThresholdUsd} />
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
