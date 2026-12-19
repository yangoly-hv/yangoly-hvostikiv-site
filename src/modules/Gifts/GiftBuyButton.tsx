"use client";

import { useTranslations } from "next-intl";

import CheckoutDialog from "@/features/donation/ui/CheckoutDialog";
import { useCheckoutRates } from "@/providers/CheckoutRatesProvider";
import { cn } from "@/shared/utils";

import type { Gift } from "@/features/gifts/model/types";
import { toApproxUsd } from "@/features/gifts/model/sort";
import { formatUah, formatUsd } from "@/features/gifts/ui/format";

type Props = {
  gift: Pick<Gift, "id" | "title" | "priceUah" | "minAmountUah">;
  locale: string;
  boardThresholdUsd: number;
  className?: string;
  label?: string;
};

/** "Купити": opens the donor form straight away, no cart. */
export default function GiftBuyButton({ gift, locale, boardThresholdUsd, className, label }: Props) {
  const t = useTranslations("Gifts");
  const rates = useCheckoutRates();
  const price = gift.priceUah;
  const buyLabel = label ?? t("buy");
  return (
    <CheckoutDialog
      triggerLabel={buyLabel}
      triggerAriaLabel={`${buyLabel}: ${gift.title}`}
      triggerClassName={cn(
        "inline-flex h-11 shrink-0 items-center justify-center rounded-full bg-green px-5 text-[14px] font-bold uppercase text-white transition-[filter] hover:brightness-110 active:scale-[0.98]",
        className,
      )}
      title={gift.title}
      subtitle={
        price ? (
          <>
            {formatUah(price, locale)} <span className="text-dark/45">≈ {formatUsd(toApproxUsd(price, rates.USD))}</span>
            {price >= boardThresholdUsd * rates.USD ? (
              <span className="mt-1 block">{t("boardHint", { usd: boardThresholdUsd })}</span>
            ) : null}
          </>
        ) : (
          t("boardHint", { usd: boardThresholdUsd })
        )
      }
      form={{
        purpose: "gift",
        targetId: gift.id,
        targetName: gift.title,
        rates,
        withGiftExtras: true,
        mode: { kind: "gift", priceUah: price, minAmountUah: gift.minAmountUah },
      }}
    />
  );
}
