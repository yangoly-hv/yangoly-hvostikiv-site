"use client";

import { useMemo, useState } from "react";
import { useTranslations } from "next-intl";

import { trackFunnelStep } from "@/shared/lib/analytics";
import { cn } from "@/shared/utils";

import { countByCategory, filterGifts, sortGifts } from "@/features/gifts/model/sort";
import { giftCategories, giftSorts, type Gift, type GiftCategory, type GiftSort } from "@/features/gifts/model/types";
import GiftCard from "./GiftCard";

type Props = { gifts: Gift[]; locale: string; boardThresholdUsd: number };

const chip = (active: boolean) =>
  cn(
    "inline-flex h-10 shrink-0 items-center gap-2 rounded-full px-4 text-[14px] font-semibold transition-colors",
    active ? "border border-green bg-green text-white" : "border border-dark/10 bg-white text-dark hover:border-green hover:text-green",
  );

export default function GiftCatalog({ gifts, locale, boardThresholdUsd }: Props) {
  const t = useTranslations("Gifts");
  const [category, setCategory] = useState<GiftCategory | "all">("all");
  const [sort, setSort] = useState<GiftSort>("needed");
  const counts = useMemo(() => countByCategory(gifts), [gifts]);
  const visible = useMemo(() => sortGifts(filterGifts(gifts, category), sort), [gifts, category, sort]);
  const categories = (["all", ...giftCategories] as const).filter((key) => (counts[key] ?? 0) > 0);

  return (
    <div className="flex flex-col gap-[var(--stack-md)]">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div
          role="group"
          aria-label={t("title")}
          className="-mx-[var(--gutter)] flex gap-2 overflow-x-auto px-[var(--gutter)] pb-1 [scrollbar-width:none] lg:mx-0 lg:flex-wrap lg:px-0"
        >
          {categories.map((key) => (
            <button
              key={key}
              type="button"
              aria-pressed={category === key}
              onClick={() => {
                setCategory(key);
                trackFunnelStep("gifts_filter", { category: key });
              }}
              className={chip(category === key)}
            >
              {t(`categories.${key}`)}
              <span className={cn("numeric-font text-[12px]", category === key ? "text-white/75" : "text-dark/45")}>
                {counts[key]}
              </span>
            </button>
          ))}
        </div>
        <div
          role="radiogroup"
          aria-label={t("sortLabel")}
          className="flex self-start rounded-full bg-white p-1 shadow-[var(--shadow-card)]"
        >
          {giftSorts.map((key) => (
            <button
              key={key}
              type="button"
              role="radio"
              aria-checked={sort === key}
              onClick={() => setSort(key)}
              className={cn(
                "h-9 rounded-full px-3 text-[13px] font-semibold transition-colors sm:px-4 sm:text-[14px]",
                sort === key ? "bg-green text-white" : "text-dark/70 hover:text-dark",
              )}
            >
              {t(`sort.${key}`)}
            </button>
          ))}
        </div>
      </div>

      <ul className="grid gap-[var(--stack-md)] sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4" data-testid="gift-grid">
        {visible.map((gift, index) => (
          <li key={gift.id}>
            <GiftCard gift={gift} locale={locale} boardThresholdUsd={boardThresholdUsd} priority={index < 4} />
          </li>
        ))}
      </ul>
    </div>
  );
}
