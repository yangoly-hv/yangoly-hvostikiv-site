"use client";

import { useTranslations } from "next-intl";

import { Link } from "@/i18n/navigation";
import { useCheckoutRates } from "@/providers/CheckoutRatesProvider";
import SafeImage from "@/shared/components/SafeImage/SafeImage";

import type { Gift } from "@/features/gifts/model/types";
import { toApproxUsd } from "@/features/gifts/model/sort";
import { formatUah, formatUsd } from "@/features/gifts/ui/format";
import GiftBuyButton from "./GiftBuyButton";

type Props = { gift: Gift; locale: string; boardThresholdUsd: number; priority?: boolean };

/** Photo on top, title, then one row: price left, "Купити" right. */
export default function GiftCard({ gift, locale, boardThresholdUsd, priority }: Props) {
  const t = useTranslations("Gifts");
  const rates = useCheckoutRates();
  return (
    <article
      className="card-surface group relative flex h-full flex-col overflow-hidden transition-shadow duration-300 hover:shadow-[var(--shadow-card-hover)]"
      data-testid="gift-card"
    >
      <div className="relative aspect-[4/3] overflow-hidden bg-orange-bg">
        {gift.imageUrl ? (
          <SafeImage
            src={gift.imageUrl}
            alt={gift.imageAlt}
            fill
            unoptimized
            priority={priority}
            sizes="(min-width: 1280px) 25vw, (min-width: 640px) 50vw, 100vw"
            className="object-cover transition-transform duration-500 group-hover:scale-[1.03]"
          />
        ) : (
          // Until the fund uploads a photo: a quiet paw mark, not an empty box.
          <svg aria-hidden="true" viewBox="0 0 64 64" className="absolute left-1/2 top-1/2 h-14 w-14 -translate-x-1/2 -translate-y-1/2 text-green/25" fill="currentColor">
            <ellipse cx="18" cy="24" rx="6" ry="8" />
            <ellipse cx="32" cy="17" rx="6" ry="8" />
            <ellipse cx="46" cy="24" rx="6" ry="8" />
            <path d="M32 30c-9 0-17 10-17 17 0 5 4 7 8 7 4 0 6-2 9-2s5 2 9 2c4 0 8-2 8-7 0-7-8-17-17-17z" />
          </svg>
        )}
        {gift.isUrgent ? (
          <span className="absolute left-3 top-3 rounded-full bg-orange-bright px-3 py-1 text-[12px] font-bold uppercase text-dark">
            {t("urgent")}
          </span>
        ) : null}
      </div>
      <div className="flex flex-1 flex-col gap-2 p-4 sm:p-5">
        <h3 className="text-[17px] font-bold leading-[130%] text-dark [overflow-wrap:anywhere]">
          <Link
            href={`/gifts/${gift.slug}`}
            className="after:absolute after:inset-0 after:content-[''] focus-visible:outline-none"
          >
            {gift.title}
          </Link>
        </h3>
        {gift.shortDescription ? (
          <p className="line-clamp-2 text-[14px] leading-[150%] text-dark/65">{gift.shortDescription}</p>
        ) : null}
        <div className="mt-auto flex items-center justify-between gap-3 pt-3">
          {gift.priceUah ? (
            <p className="min-w-0">
              <span className="numeric-font block whitespace-nowrap font-arial text-[18px] text-dark">
                {formatUah(gift.priceUah, locale)}
              </span>
              <span className="block whitespace-nowrap text-[13px] text-dark/50">
                ≈ {formatUsd(toApproxUsd(gift.priceUah, rates.USD))}
              </span>
            </p>
          ) : (
            <p className="min-w-0 text-[15px] font-semibold text-dark">{t("anyAmount")}</p>
          )}
          <GiftBuyButton gift={gift} locale={locale} boardThresholdUsd={boardThresholdUsd} className="relative z-10" />
        </div>
      </div>
    </article>
  );
}
