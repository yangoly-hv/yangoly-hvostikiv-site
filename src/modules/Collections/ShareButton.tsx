"use client";

import { useEffect, useState } from "react";

import { cn } from "@/shared/utils";

type ShareButtonProps = {
  anchor: string;
  title: string;
  label: string;
  copiedLabel: string;
  className?: string;
};

/** Native share sheet on phones, copy-to-clipboard elsewhere. Links to /fundraisers#anchor. */
export default function ShareButton({ anchor, title, label, copiedLabel, className }: ShareButtonProps) {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!copied) return;
    const timer = window.setTimeout(() => setCopied(false), 2200);
    return () => window.clearTimeout(timer);
  }, [copied]);

  const share = async () => {
    const url = `${window.location.origin}${window.location.pathname}#${encodeURIComponent(anchor)}`;
    const isTouch = window.matchMedia("(pointer: coarse)").matches;

    if (isTouch && typeof navigator.share === "function") {
      try {
        await navigator.share({ title, url });
        return;
      } catch (error) {
        if (error instanceof DOMException && error.name === "AbortError") return;
      }
    }

    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
    } catch {
      window.prompt(label, url);
    }
  };

  return (
    <button type="button" onClick={share} className={cn(className, "relative")} aria-live="polite">
      <span className="inline-flex items-center justify-center gap-2">
        {copied ? (
          <svg aria-hidden viewBox="0 0 20 20" className="h-[18px] w-[18px]" fill="none">
            <path d="M4 10.5l4 4 8-9" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        ) : (
          <svg aria-hidden viewBox="0 0 20 20" className="h-[18px] w-[18px]" fill="none">
            <path
              d="M8.5 11.5l3-3M7 9l-1.8 1.8a3 3 0 004.2 4.2L11.2 13M13 11l1.8-1.8a3 3 0 00-4.2-4.2L8.8 7"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
            />
          </svg>
        )}
        {copied ? copiedLabel : label}
      </span>
    </button>
  );
}
