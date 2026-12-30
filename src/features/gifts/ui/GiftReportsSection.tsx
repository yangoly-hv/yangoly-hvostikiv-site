import { getTranslations } from "next-intl/server";

import type { AppLocale } from "@/shared/config/site";
import SafeImage from "@/shared/components/SafeImage/SafeImage";

import type { GiftReport } from "../server/data";
import { formatUah } from "./format";

const formatDay = (iso: string, locale: AppLocale) =>
  new Intl.DateTimeFormat(locale === "en" ? "en-GB" : "uk-UA", { day: "numeric", month: "long", timeZone: "UTC" }).format(
    new Date(`${iso}T00:00:00Z`),
  );

/** Published biweekly gift reports on the reporting page. */
export default async function GiftReportsSection({ reports, locale }: { reports: GiftReport[]; locale: AppLocale }) {
  if (!reports.length) return null;
  const t = await getTranslations({ locale, namespace: "GiftReports" });

  return (
    <section id="gift-reports" className="section-y scroll-mt-[96px]" data-testid="gift-reports">
      <div className="site-container">
        <h2 className="section-title mb-[var(--stack-lg)] text-dark">{t("title")}</h2>
        <ul className="grid gap-[var(--stack-md)] lg:grid-cols-2">
          {reports.map((report) => (
            <li key={report.id} className="card-surface flex flex-col overflow-hidden">
              {report.photoUrls[0] ? (
                <div className="relative aspect-[16/9] bg-orange-bg">
                  <SafeImage src={report.photoUrls[0]} alt="" fill unoptimized sizes="(min-width: 1024px) 50vw, 100vw" className="object-cover" />
                </div>
              ) : null}
              <div className="flex flex-col gap-4 p-5 sm:p-6">
                <h3 className="font-arial text-[17px] uppercase text-dark">
                  {t("period", { start: formatDay(report.periodStart, locale), end: formatDay(report.periodEnd, locale) })}
                </h3>
                <dl className="grid grid-cols-2 gap-3">
                  <div className="rounded-[12px] bg-orange-bg p-3">
                    <dt className="text-[13px] text-dark/60">{t("fromSite")}</dt>
                    <dd className="numeric-font font-arial text-[20px] text-dark">{formatUah(report.donationsUah, locale)}</dd>
                  </div>
                  <div className="rounded-[12px] bg-orange-bg p-3">
                    <dt className="text-[13px] text-dark/60">
                      {t("bought")} · {t("catalog")}
                    </dt>
                    <dd className="numeric-font font-arial text-[20px] text-dark">{formatUah(report.catalogUah, locale)}</dd>
                  </div>
                </dl>
                {report.items.length ? (
                  <table className="w-full text-left text-[14px]">
                    <thead className="text-[12px] uppercase text-dark/50">
                      <tr>
                        <th className="pb-2 font-semibold">{t("item")}</th>
                        <th className="pb-2 text-right font-semibold">{t("count")}</th>
                        <th className="pb-2 text-right font-semibold">{t("sum")}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-dark/10">
                      {report.items.map((item) => (
                        <tr key={item.giftTitle}>
                          <td className="py-2 pr-3 text-dark [overflow-wrap:anywhere]">{item.giftTitle}</td>
                          <td className="numeric-font py-2 text-right text-dark/80">{item.count}</td>
                          <td className="numeric-font whitespace-nowrap py-2 pl-3 text-right text-dark/80">{formatUah(item.amountUah, locale)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                ) : null}
                {report.note ? <p className="whitespace-pre-line text-[14px] leading-[150%] text-dark/75">{report.note}</p> : null}
                {report.photoUrls.length > 1 ? (
                  <div className="grid grid-cols-3 gap-2">
                    {report.photoUrls.slice(1, 7).map((url) => (
                      <div key={url} className="relative aspect-square overflow-hidden rounded-[10px] bg-orange-bg">
                        <SafeImage src={url} alt="" fill unoptimized sizes="160px" className="object-cover" />
                      </div>
                    ))}
                  </div>
                ) : null}
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
