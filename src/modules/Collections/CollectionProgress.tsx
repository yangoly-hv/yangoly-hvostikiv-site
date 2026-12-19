"use client";

import { motion, useReducedMotion } from "motion/react";

import type { CollectionViewModel } from "@/features/collections/model/types";
import type { JarProgressState } from "./useJarProgress";
import type { CollectionLabels } from "./labels";

const formatUah = (amount: number) =>
  Math.floor(amount).toLocaleString("uk-UA").replace(/ /g, " ");

type CollectionProgressProps = {
  collection: Pick<CollectionViewModel, "goal" | "collected" | "collectedOnSite" | "title">;
  labels: Pick<CollectionLabels, "collected" | "goal">;
  jar: JarProgressState;
};

export default function CollectionProgress({ collection, labels, jar }: CollectionProgressProps) {
  const reduceMotion = useReducedMotion();

  if (jar.state === "loading") {
    return (
      <div aria-hidden className="rounded-[12px] bg-orange-bg p-4 xl:p-6">
        <div className="mb-2 h-[30px] w-[150px] animate-pulse rounded-[6px] bg-green/10 xl:h-[36px]" />
        <div className="mb-4 h-[14px] w-[120px] animate-pulse rounded-[6px] bg-dark/5" />
        <div className="h-[12px] w-full animate-pulse rounded-full bg-green/10 xl:h-[14px]" />
      </div>
    );
  }

  const live = jar.state === "ready" ? jar.progress : null;
  // The jar does not see card payments made on the site, so add them.
  const current = live ? live.balanceUah + collection.collectedOnSite : collection.collected;
  const goal = live?.goalUah ?? collection.goal;
  const hasGoal = typeof goal === "number" && goal > 0;

  if (!hasGoal && current <= 0) return null;

  // Nothing counted yet and no live jar: show the goal itself, not "0 ₴ · 0%".
  if (hasGoal && current <= 0 && !live) {
    return (
      <div className="rounded-[12px] bg-orange-bg p-4 xl:p-6">
        <div className="text-[11px] font-semibold uppercase tracking-[0.08em] text-dark/55 xl:text-[12px]">
          {labels.goal}
        </div>
        <div className="numeric-font font-arial text-[24px] leading-[120%] text-green whitespace-nowrap xl:text-[32px]">
          {formatUah(goal)}&nbsp;₴
        </div>
      </div>
    );
  }

  const percent = hasGoal ? Math.min(100, Math.round((current / goal) * 100)) : null;
  const barWidth = percent === null ? 0 : Math.max(percent, 3);

  return (
    <div className="rounded-[12px] bg-orange-bg p-4 xl:p-6">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="text-[11px] font-semibold uppercase tracking-[0.08em] text-dark/55 xl:text-[12px]">
            {labels.collected}
          </div>
          <div className="numeric-font font-arial text-[24px] leading-[120%] text-green whitespace-nowrap xl:text-[32px]">
            {formatUah(current)}&nbsp;₴
          </div>
        </div>
        {percent !== null ? (
          <div className="numeric-font shrink-0 rounded-full bg-green px-3 py-[6px] text-[13px] font-bold leading-none text-white xl:text-[15px]">
            {percent}%
          </div>
        ) : null}
      </div>

      {hasGoal ? (
        <>
          <div
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={percent ?? 0}
            aria-label={`${collection.title}: ${formatUah(current)} ₴ / ${formatUah(goal)} ₴`}
            className="relative mt-3 h-[12px] overflow-hidden rounded-full bg-green/12 xl:h-[14px]"
          >
            <motion.div
              className="relative h-full overflow-hidden rounded-full bg-gradient-to-r from-green to-green-soft"
              initial={reduceMotion ? { width: `${barWidth}%` } : { width: "0%" }}
              whileInView={{ width: `${barWidth}%` }}
              viewport={{ once: true, amount: 0.8 }}
              transition={{ duration: 1.2, ease: [0.22, 1, 0.36, 1], delay: 0.15 }}
            >
              <span aria-hidden="true" className="progress-shimmer" />
            </motion.div>
          </div>
          <div className="mt-2 flex justify-between gap-3 text-[12px] leading-[130%] text-dark/60 xl:text-[14px]">
            <span>{labels.goal}</span>
            <span className="numeric-font font-semibold whitespace-nowrap text-dark/80">
              {formatUah(goal)}&nbsp;₴
            </span>
          </div>
        </>
      ) : null}
    </div>
  );
}
