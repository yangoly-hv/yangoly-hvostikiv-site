"use client";

import type { ReactNode } from "react";

import type { CollectionViewModel } from "@/features/collections/model/types";
import { currenciesForLocale, donationPresets } from "@/features/donation/model/presets";
import CheckoutDialog from "@/features/donation/ui/CheckoutDialog";
import { useCheckoutRates } from "@/providers/CheckoutRatesProvider";
import MetaTrackedLink from "@/shared/components/MetaTrackedLink/MetaTrackedLink";
import { cn } from "@/shared/utils";

import CollectionProgress from "./CollectionProgress";
import { primaryButtonClassName } from "./buttonStyles";
import type { CollectionLabels } from "./labels";
import { useJarProgress } from "./useJarProgress";

type CollectionFundingProps = {
  collection: Pick<CollectionViewModel, "id" | "goal" | "collected" | "collectedOnSite" | "title" | "jarUrl" | "longJarId">;
  labels: CollectionLabels;
  locale: "uk" | "en";
  /** Second button (details link or share). */
  secondary: ReactNode;
};

/** Progress panel + actions. One jar request per card feeds both. */
export default function CollectionFunding({ collection, labels, locale, secondary }: CollectionFundingProps) {
  const jar = useJarProgress(collection.longJarId);
  const rates = useCheckoutRates();
  // The Studio link wins; older fundraisers without one use the jar's own link.
  const jarUrl =
    collection.jarUrl ?? (jar.state === "ready" ? (jar.progress.jarUrl ?? null) : null);

  return (
    <div className="mt-auto flex flex-col gap-4 xl:gap-5">
      <CollectionProgress collection={collection} labels={labels} jar={jar} />

      <div className="flex flex-col gap-3 sm:flex-row">
        <CheckoutDialog
          triggerLabel={labels.support}
          triggerClassName={cn(primaryButtonClassName, "sm:flex-1")}
          title={labels.checkoutTitle}
          subtitle={collection.title}
          form={{
            purpose: "collection",
            targetId: collection.id,
            targetName: collection.title,
            rates,
            mode: { kind: "amount", presets: donationPresets, currencies: currenciesForLocale(locale) },
          }}
        />
        {secondary}
      </div>
      {jarUrl ? (
        <MetaTrackedLink
          href={jarUrl}
          event="Donate"
          target="_blank"
          rel="noopener noreferrer"
          className="self-center text-[14px] font-semibold text-green underline decoration-green/40 underline-offset-4 hover:decoration-green sm:self-start"
        >
          {labels.jarLink}
        </MetaTrackedLink>
      ) : null}
    </div>
  );
}
