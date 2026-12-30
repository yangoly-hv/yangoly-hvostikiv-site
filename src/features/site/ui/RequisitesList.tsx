import { getTranslations } from "next-intl/server";

import type { AppLocale } from "@/shared/config/site";
import { cn } from "@/shared/utils";

import { FUND_LEGAL_NAME, formatIban, hasBankDetails, type Requisites } from "../model/requisites";
import CopyButton from "./CopyButton";

type Props = {
  requisites: Requisites;
  locale: AppLocale;
  /** "card" for the donate page, "compact" for the footer. */
  variant?: "card" | "compact";
  className?: string;
};

/** Fund bank details from the Studio's site settings. Rows without a value are skipped. */
export default async function RequisitesList({ requisites, locale, variant = "card", className }: Props) {
  const t = await getTranslations({ locale, namespace: "Requisites" });
  const rows = [
    { label: t("edrpou"), value: requisites.edrpou, copy: true },
    { label: t("iban"), value: requisites.iban && formatIban(requisites.iban), raw: requisites.iban, copy: true },
    { label: t("ibanUsd"), value: requisites.ibanUsd && formatIban(requisites.ibanUsd), raw: requisites.ibanUsd, copy: true },
    { label: t("ibanEur"), value: requisites.ibanEur && formatIban(requisites.ibanEur), raw: requisites.ibanEur, copy: true },
    { label: t("swift"), value: requisites.swift, copy: true },
    { label: t("bank"), value: requisites.bankName, copy: false },
  ].filter((row): row is typeof row & { value: string } => Boolean(row.value));

  if (variant === "compact") {
    return (
      <div className={cn("text-[13px] leading-[160%] text-dark/70", className)} data-testid="requisites">
        <p className="font-semibold text-dark">{FUND_LEGAL_NAME[locale]}</p>
        {rows.map((row) => (
          <p key={row.label} className="[overflow-wrap:anywhere]">
            {row.label}: <span className="text-dark">{row.value}</span>
          </p>
        ))}
        {requisites.nonProfitStatus ? <p>{requisites.nonProfitStatus}</p> : null}
      </div>
    );
  }

  return (
    <div className={cn("card-surface p-5 sm:p-6", className)} data-testid="requisites">
      <p className="mb-4 font-semibold text-dark">{FUND_LEGAL_NAME[locale]}</p>
      <dl className="flex flex-col divide-y divide-dark/10">
        {rows.map((row) => (
          <div key={row.label} className="flex flex-wrap items-center gap-x-4 gap-y-1 py-3">
            <dt className="w-full text-[13px] text-dark/60 sm:w-[120px]">{row.label}</dt>
            <dd className="numeric-font min-w-0 flex-1 text-[15px] text-dark [overflow-wrap:anywhere]">{row.value}</dd>
            {row.copy ? <CopyButton value={row.raw ?? row.value} label={t("copy")} copiedLabel={t("copied")} /> : null}
          </div>
        ))}
        {hasBankDetails(requisites) ? (
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 py-3">
            <dt className="w-full text-[13px] text-dark/60 sm:w-[120px]">{t("purpose")}</dt>
            <dd className="min-w-0 flex-1 text-[15px] text-dark">{t("purposeValue")}</dd>
          </div>
        ) : null}
      </dl>
      {requisites.nonProfitStatus ? <p className="mt-4 text-[13px] leading-[150%] text-dark/65">{requisites.nonProfitStatus}</p> : null}
    </div>
  );
}
