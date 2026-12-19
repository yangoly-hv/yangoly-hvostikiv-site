import type { ReactNode } from "react";

import { Link } from "@/i18n/navigation";
import type { CollectionViewModel } from "@/features/collections/model/types";
import { formatEndDate } from "@/features/collections/model/kyivDate";
import { PawIcon } from "@/shared/components/Icons/PawIcon";
import SafeImage from "@/shared/components/SafeImage/SafeImage";
import { cn } from "@/shared/utils";

import CollectionFunding from "./CollectionFunding";
import { outlineButtonClassName } from "./buttonStyles";
import ShareButton from "./ShareButton";
import type { CollectionLabels } from "./labels";

type CollectionCardProps = {
  collection: CollectionViewModel;
  labels: CollectionLabels;
  locale: "uk" | "en";
  today: string;
  /** "compact" on the home page (summary + details link), "full" on /fundraisers. */
  variant: "compact" | "full";
  /** Rendered rich description for the full variant. */
  description?: ReactNode;
  /** Photo on the right on desktop — cards alternate sides for rhythm. */
  reverse?: boolean;
  priority?: boolean;
};

export default function CollectionCard({
  collection,
  labels,
  locale,
  today,
  variant,
  description,
  reverse = false,
  priority = false,
}: CollectionCardProps) {
  const isFull = variant === "full";
  const untilLabel = collection.endDate
    ? labels.until.replace("{date}", formatEndDate(collection.endDate, locale, today))
    : null;
  const TitleTag = isFull ? "h2" : "h3";

  return (
    <article
      id={isFull ? collection.anchor : undefined}
      className={cn(
        "group grid scroll-mt-[96px] overflow-hidden rounded-[16px] bg-white shadow-blogCard transition-shadow duration-300 hover:shadow-[0px_14px_48px_4px_rgba(76,123,103,0.18)] md:grid-cols-2 xl:scroll-mt-[120px]",
      )}
    >
      {/* Photo: flush with the card edges, full card height on desktop. */}
      <div
        className={cn(
          "relative aspect-705/580 overflow-hidden bg-green md:aspect-auto md:min-h-[440px] xl:min-h-[520px]",
          reverse && "md:order-2",
        )}
      >
        {collection.imageUrl ? (
          <SafeImage
            src={collection.imageUrl}
            alt={collection.imageAlt}
            fill
            unoptimized
            priority={priority}
            sizes="(min-width: 768px) 50vw, 100vw"
            className="object-cover transition-transform duration-700 ease-out group-hover:scale-[1.03]"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-green to-green-soft">
            <PawIcon className="h-[36%] w-[36%] text-white/35" />
          </div>
        )}
        {untilLabel ? (
          <span className="absolute left-4 top-4 inline-flex items-center gap-[7px] rounded-full bg-white px-[14px] py-[8px] text-[12px] font-semibold leading-none text-dark shadow-[0_4px_14px_rgba(0,0,0,0.14)] xl:left-6 xl:top-6 xl:text-[14px]">
            <svg aria-hidden viewBox="0 0 16 16" className="h-[14px] w-[14px] text-green xl:h-[16px] xl:w-[16px]" fill="none">
              <rect x="2" y="3" width="12" height="11" rx="2.5" stroke="currentColor" strokeWidth="1.6" />
              <path d="M2 6.5h12M5.5 1.8v2.4M10.5 1.8v2.4" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
            </svg>
            {untilLabel}
          </span>
        ) : null}
      </div>

      <div className="flex min-w-0 flex-col gap-4 p-5 sm:p-7 md:p-8 xl:gap-6 xl:p-12 desk:p-14">
        <TitleTag className="font-arial text-[19px] leading-[128%] text-dark [overflow-wrap:anywhere] sm:text-[22px] xl:text-[30px]">
          {collection.title}
        </TitleTag>

        {isFull && description ? (
          <div className="text-[14px] leading-[160%] text-dark/80 xl:text-[17px] [&_a]:text-green [&_a]:underline [&_li]:mb-1 [&_ol]:mb-3 [&_ol]:list-decimal [&_ol]:pl-5 [&_p:last-child]:mb-0 [&_p]:mb-3 [&_strong]:font-semibold [&_strong]:text-dark [&_ul]:mb-3 [&_ul]:list-disc [&_ul]:pl-5">
            {description}
          </div>
        ) : collection.summary ? (
          <p className="line-clamp-5 text-[14px] leading-[160%] text-dark/75 xl:text-[17px]">
            {collection.summary}
          </p>
        ) : null}

        <CollectionFunding
          locale={locale}
          collection={collection}
          labels={labels}
          secondary={
            isFull ? (
              <ShareButton
                anchor={collection.anchor}
                title={collection.title}
                label={labels.share}
                copiedLabel={labels.copied}
                className={cn(outlineButtonClassName, "sm:flex-1")}
              />
            ) : (
              <Link
                href={`/fundraisers#${encodeURIComponent(collection.anchor)}`}
                className={cn(outlineButtonClassName, "sm:flex-1")}
              >
                {labels.details}
              </Link>
            )
          }
        />
      </div>
    </article>
  );
}
