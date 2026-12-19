"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { useTranslations } from "next-intl";

import { trackFunnelStep } from "@/shared/lib/analytics";
import { cn } from "@/shared/utils";

import CheckoutForm, { type CheckoutFormProps } from "./CheckoutForm";

type CheckoutDialogProps = {
  triggerLabel: ReactNode;
  triggerClassName?: string;
  triggerAriaLabel?: string;
  title: string;
  subtitle?: ReactNode;
  form: CheckoutFormProps;
};

/**
 * A pay button that opens the donor form in a modal sheet. Native <dialog>:
 * focus stays inside, Escape closes it, and a closed dialog is display:none.
 */
export default function CheckoutDialog({ triggerLabel, triggerClassName, triggerAriaLabel, title, subtitle, form }: CheckoutDialogProps) {
  const t = useTranslations("Checkout");
  const dialog = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const node = dialog.current;
    if (!node) return;
    if (open && !node.open) node.showModal();
    if (!open && node.open) node.close();
    document.documentElement.style.overflow = open ? "hidden" : "";
    return () => {
      document.documentElement.style.overflow = "";
    };
  }, [open]);

  return (
    <>
      <button
        type="button"
        aria-label={triggerAriaLabel}
        aria-haspopup="dialog"
        className={triggerClassName}
        onClick={(event) => {
          event.preventDefault();
          event.stopPropagation();
          trackFunnelStep("checkout_opened", { donation_purpose: form.purpose });
          setOpen(true);
        }}
      >
        {triggerLabel}
      </button>
      <dialog
        ref={dialog}
        aria-label={title}
        onClose={() => setOpen(false)}
        onClick={(event) => {
          if (event.target === dialog.current) setOpen(false);
        }}
        className="m-0 h-full max-h-none w-full max-w-none bg-transparent p-0 backdrop:bg-dark/60 sm:m-auto sm:h-auto sm:max-h-[calc(100dvh-48px)] sm:w-[560px] sm:rounded-[var(--radius-card)]"
      >
        {open ? (
          <div className="flex h-full flex-col bg-white sm:h-auto sm:max-h-[calc(100dvh-48px)] sm:rounded-[var(--radius-card)]">
            <div className="flex items-start gap-4 border-b border-dark/10 px-5 py-4 sm:px-6">
              <div className="min-w-0 flex-1">
                <h2 className="font-arial text-[18px] uppercase leading-[125%] text-dark [overflow-wrap:anywhere]">{title}</h2>
                {subtitle ? <div className="mt-1 text-[14px] text-dark/65">{subtitle}</div> : null}
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label={t("close")}
                className="-mr-2 inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-dark hover:bg-dark/5"
              >
                <svg aria-hidden="true" viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                  <path d="M6 6l12 12M18 6L6 18" />
                </svg>
              </button>
            </div>
            <div className={cn("flex-1 overflow-y-auto overscroll-contain px-5 py-5 pb-[max(20px,env(safe-area-inset-bottom))] sm:px-6")}>
              <CheckoutForm {...form} />
            </div>
          </div>
        ) : null}
      </dialog>
    </>
  );
}
