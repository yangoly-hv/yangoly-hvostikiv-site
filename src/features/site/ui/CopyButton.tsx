"use client";

import { useState } from "react";

export default function CopyButton({ value, label, copiedLabel }: { value: string; label: string; copiedLabel: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(value);
          setCopied(true);
          window.setTimeout(() => setCopied(false), 1600);
        } catch {
          // Clipboard blocked: the value stays selectable on the page.
        }
      }}
      className="shrink-0 rounded-full border border-green/40 px-3 py-1 text-[12px] font-semibold text-green transition-colors hover:bg-green hover:text-white"
      aria-live="polite"
    >
      {copied ? copiedLabel : label}
    </button>
  );
}
