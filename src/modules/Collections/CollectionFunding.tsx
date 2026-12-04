"use client";

import type { ReactNode } from "react";

import type { CollectionViewModel } from "@/features/collections/model/types";
import MetaTrackedLink from "@/shared/components/MetaTrackedLink/MetaTrackedLink";
import { cn } from "@/shared/utils";

import CollectionProgress from "./CollectionProgress";
import { primaryButtonClassName } from "./buttonStyles";
import type { CollectionLabels } from "./labels";
import { useJarProgress } from "./useJarProgress";

type CollectionFundingProps = {
  collection: Pick<CollectionViewModel, "goal" | "collected" | "title" | "jarUrl" | "longJarId">;
  labels: CollectionLabels;
  /** Second button (details link or share). */
  secondary: ReactNode;
};

/** Progress panel + actions. One jar request per card feeds both. */
export default function CollectionFunding({ collection, labels, secondary }: CollectionFundingProps) {
  const jar = useJarProgress(collection.longJarId);
  // The Studio link wins; older fundraisers without one use the jar's own link.
  const jarUrl =
    collection.jarUrl ?? (jar.state === "ready" ? (jar.progress.jarUrl ?? null) : null);

  return (
    <div className="mt-auto flex flex-col gap-4 xl:gap-5">
      <CollectionProgress collection={collection} labels={labels} jar={jar} />

      <div className="flex flex-col gap-3 sm:flex-row">
        {jarUrl ? (
          <MetaTrackedLink
            href={jarUrl}
            event="Donate"
            target="_blank"
            rel="noopener noreferrer"
            className={cn(primaryButtonClassName, "sm:flex-1")}
          >
            {labels.support}
          </MetaTrackedLink>
        ) : null}
        {secondary}
      </div>
    </div>
  );
}
