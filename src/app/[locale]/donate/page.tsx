import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";

import { Link } from "@/i18n/navigation";
import { outlineButtonClassName, primaryButtonClassName } from "@/modules/Collections/buttonStyles";
import { currenciesForLocale } from "@/features/donation/model/presets";
import DonateCheckout from "@/features/donation/ui/DonateCheckout";
import { getSiteSettings } from "@/features/site/server/data";
import RequisitesList from "@/features/site/ui/RequisitesList";
import { getExchangeRates } from "@/shared/lib/exchangeRates.server";
import { getPageMetadata } from "@/shared/lib/metadata";
import type { PageParams } from "@/shared/types";

export async function generateMetadata({ params }: PageParams): Promise<Metadata> {
  const { locale } = await params;
  return getPageMetadata({ locale, key: "donate", path: "/donate" });
}

export default async function DonatePage({ params }: PageParams) {
  const { locale } = await params;
  setRequestLocale(locale);

  const [t, settings, rates] = await Promise.all([
    getTranslations({ locale, namespace: "DonatePage" }),
    getSiteSettings(),
    getExchangeRates(),
  ]);

  return (
    <section className="pb-[calc(var(--section-y)/2)] pt-[40px] xl:pt-[72px]">
      <div className="site-container">
        <header className="mb-[var(--stack-lg)] max-w-[760px]">
          <h1 className="section-title text-dark">{t("title")}</h1>
          <p className="mt-[var(--stack-sm)] text-[16px] leading-[150%] text-dark/75 lg:text-[18px]">{t("lede")}</p>
        </header>

        <div className="grid gap-[var(--stack-md)] lg:grid-cols-12 lg:gap-8">
          <div className="card-surface p-5 sm:p-8 lg:col-span-7">
            <DonateCheckout currencies={currenciesForLocale(locale)} rates={{ USD: rates.USD, EUR: rates.EUR }} targetName="Підтримка роботи фонду" />
          </div>

          <aside className="flex flex-col gap-[var(--stack-md)] lg:col-span-5">
            {settings.showGiftsCatalog ? (
              <div className="card-surface flex flex-col gap-3 p-5 sm:p-6">
                <h2 className="font-arial text-[18px] uppercase text-dark">{t("giftsTitle")}</h2>
                <p className="text-[15px] leading-[150%] text-dark/75">{t("giftsText")}</p>
                <Link href="/gifts" className={`${primaryButtonClassName} self-start`}>
                  {t("giftsButton")}
                </Link>
              </div>
            ) : null}

            {settings.oneTimeDonationJarUrl ? (
              <div className="card-surface flex flex-col gap-3 p-5 sm:p-6">
                <h2 className="font-arial text-[18px] uppercase text-dark">{t("jarTitle")}</h2>
                <p className="text-[15px] leading-[150%] text-dark/75">{t("jarText")}</p>
                <a href={settings.oneTimeDonationJarUrl} target="_blank" rel="noopener noreferrer" className={`${outlineButtonClassName} self-start`}>
                  {t("jarButton")}
                </a>
              </div>
            ) : null}

            <div id="requisites" className="scroll-mt-[110px]">
              <h2 className="mb-[var(--stack-sm)] font-arial text-[18px] uppercase text-dark">{t("requisitesTitle")}</h2>
              <RequisitesList requisites={settings.requisites} locale={locale} />
            </div>
          </aside>
        </div>
      </div>
    </section>
  );
}
