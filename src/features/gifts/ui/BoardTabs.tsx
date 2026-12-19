"use client";

import { useState } from "react";

import { Link } from "@/i18n/navigation";
import SafeImage from "@/shared/components/SafeImage/SafeImage";
import { cn } from "@/shared/utils";

import type { BoardEntry, TopDonor } from "../model/types";
import { formatUah } from "./format";

export type BoardLabels = {
  recent: string;
  top: string;
  bought: string;
  anonymous: string;
  donorComment: string;
  reply: string;
  purchases: string;
  empty: string;
  toCatalog: string;
};

type Props = {
  recent: BoardEntry[];
  top: TopDonor[];
  locale: string;
  labels: BoardLabels;
  /** Pre-pluralised "N покупок" per donor, built on the server. */
  purchaseCounts: Record<string, string>;
};

const formatDate = (iso: string, locale: string) =>
  iso
    ? new Intl.DateTimeFormat(locale === "en" ? "en-GB" : "uk-UA", { day: "numeric", month: "long" }).format(new Date(iso))
    : "";

function Avatar({ name, url, size = 48 }: { name: string | null; url: string | null; size?: number }) {
  if (url) {
    return (
      <SafeImage
        src={url}
        alt=""
        width={size}
        height={size}
        unoptimized
        className="shrink-0 rounded-full object-cover"
        style={{ width: size, height: size }}
      />
    );
  }
  return (
    <span
      aria-hidden="true"
      className="flex shrink-0 items-center justify-center rounded-full bg-green/15 font-arial text-green"
      style={{ width: size, height: size, fontSize: size * 0.38 }}
    >
      {(name ?? "♥").trim().charAt(0).toUpperCase()}
    </span>
  );
}

export default function BoardTabs({ recent, top, locale, labels, purchaseCounts }: Props) {
  const [tab, setTab] = useState<"recent" | "top">("recent");
  const empty = tab === "recent" ? recent.length === 0 : top.length === 0;

  return (
    <div className="flex flex-col gap-[var(--stack-md)]">
      <div role="tablist" aria-label={labels.recent} className="flex self-start rounded-full bg-white p-1 shadow-[var(--shadow-card)]">
        {(["recent", "top"] as const).map((key) => (
          <button
            key={key}
            type="button"
            role="tab"
            id={`board-tab-${key}`}
            aria-selected={tab === key}
            aria-controls="board-panel"
            onClick={() => setTab(key)}
            className={cn(
              "h-10 rounded-full px-5 text-[14px] font-semibold transition-colors",
              tab === key ? "bg-green text-white" : "text-dark/70 hover:text-dark",
            )}
          >
            {labels[key]}
          </button>
        ))}
      </div>

      <div id="board-panel" role="tabpanel" aria-labelledby={`board-tab-${tab}`}>
        {empty ? (
          <div className="card-surface flex flex-col items-center gap-4 px-6 py-12 text-center">
            <p className="text-[16px] text-dark/70">{labels.empty}</p>
            <Link href="/gifts" className="inline-flex h-11 items-center rounded-full bg-green px-6 text-[14px] font-bold uppercase text-white">
              {labels.toCatalog}
            </Link>
          </div>
        ) : tab === "recent" ? (
          <ul className="grid gap-[var(--stack-md)] md:grid-cols-2 xl:grid-cols-3" data-testid="board-recent">
            {recent.map((entry) => (
              <li key={entry.id} className="card-surface flex flex-col overflow-hidden">
                {entry.reportPhotoUrl ? (
                  <div className="relative aspect-[4/3] bg-orange-bg">
                    <SafeImage src={entry.reportPhotoUrl} alt={entry.giftTitle} fill unoptimized sizes="(min-width: 1280px) 33vw, (min-width: 768px) 50vw, 100vw" className="object-cover" />
                  </div>
                ) : null}
                <div className="flex flex-1 flex-col gap-3 p-5">
                  <div className="flex items-center gap-3">
                    <Avatar name={entry.donorName} url={entry.donorPhotoUrl} />
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-bold text-dark">{entry.donorName ?? labels.anonymous}</p>
                      <p className="text-[13px] text-dark/55">{formatDate(entry.date, locale)}</p>
                    </div>
                    <span className="numeric-font whitespace-nowrap font-arial text-[16px] text-dark">{formatUah(entry.amountUah, locale)}</span>
                  </div>
                  <p className="text-[15px] text-dark [overflow-wrap:anywhere]">
                    {labels.bought.replace("{gift}", entry.quantity > 1 ? `${entry.giftTitle} × ${entry.quantity}` : entry.giftTitle)}
                  </p>
                  {entry.comment ? (
                    <blockquote className="rounded-[12px] bg-orange-bg px-4 py-3 text-[14px] leading-[150%] text-dark/80 [overflow-wrap:anywhere]">
                      <span className="sr-only">{labels.donorComment}: </span>«{entry.comment}»
                    </blockquote>
                  ) : null}
                  {entry.shelterReply ? (
                    <p className="border-l-2 border-green pl-3 text-[14px] leading-[150%] text-dark/80 [overflow-wrap:anywhere]">
                      <span className="block text-[12px] font-semibold uppercase text-green">{labels.reply}</span>
                      {entry.shelterReply}
                    </p>
                  ) : null}
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <ol className="card-surface flex flex-col divide-y divide-dark/10" data-testid="board-top">
            {top.map((donor, index) => (
              <li key={donor.name} className="flex items-center gap-4 px-4 py-4 sm:px-6">
                <span
                  className={cn(
                    "numeric-font flex h-8 w-8 shrink-0 items-center justify-center rounded-full font-arial text-[14px]",
                    index < 3 ? "bg-orange-bright text-dark" : "bg-orange-bg text-dark/60",
                  )}
                >
                  {index + 1}
                </span>
                <Avatar name={donor.name} url={donor.photoUrl} size={44} />
                <div className="min-w-0 flex-1">
                  <p className="truncate font-bold text-dark">{donor.name}</p>
                  <p className="text-[13px] text-dark/55">{purchaseCounts[donor.name]}</p>
                </div>
                <span className="numeric-font whitespace-nowrap font-arial text-[16px] text-dark sm:text-[18px]">{formatUah(donor.totalUah, locale)}</span>
              </li>
            ))}
          </ol>
        )}
      </div>
    </div>
  );
}
