"use client";

import { useId, useMemo, useRef, useState, type FormEvent, type ReactNode } from "react";
import { useLocale, useTranslations } from "next-intl";

import CheckBox from "@/shared/components/CheckBox/CheckBox";
import PublicOfferLink from "@/shared/components/PublicOfferLink/PublicOfferLink";
import { trackDonationStarted } from "@/shared/lib/analytics";
import { trackDonatePaymentStartedClick } from "@/shared/lib/metaPixel";
import { useReturnPath } from "@/shared/hooks/useReturnPath";
import { cn } from "@/shared/utils";

import { createCheckout } from "../api/createCheckout";
import type { DonationCurrency, DonationPurpose, DonationSchedule } from "../model/purpose";

export type CheckoutRates = { USD: number; EUR: number };

type AmountMode = {
  kind: "amount";
  presets: Record<DonationCurrency, readonly number[]>;
  currencies: readonly DonationCurrency[];
  allowMonthly?: boolean;
  initialAmount?: number;
};

type GiftMode = {
  kind: "gift";
  /** Fixed price per item; null for an "other amount" gift. */
  priceUah: number | null;
  minAmountUah: number;
};

export type CheckoutFormProps = {
  purpose: DonationPurpose;
  targetId?: string;
  targetName?: string;
  mode: AmountMode | GiftMode;
  rates: CheckoutRates;
  /** Gifts ask for an email for the photo report and an optional donor photo. */
  withGiftExtras?: boolean;
  className?: string;
  footer?: ReactNode;
};

const symbols: Record<DonationCurrency, string> = { UAH: "₴", USD: "$", EUR: "€" };

const formatMoney = (amount: number, currency: DonationCurrency, locale: string) => {
  const number = new Intl.NumberFormat(locale === "uk" ? "uk-UA" : "en-US", { maximumFractionDigits: 2 }).format(amount);
  return currency === "UAH" ? `${number} ₴` : `${symbols[currency]}${number}`;
};

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MAX_PHOTO_SIDE = 1600;

/** Downscale big phone photos in the browser so the upload stays small. */
const shrinkPhoto = async (file: File): Promise<Blob> => {
  if (typeof createImageBitmap !== "function") return file;
  try {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, MAX_PHOTO_SIDE / Math.max(bitmap.width, bitmap.height));
    if (scale === 1 && file.size < 1.5 * 1024 * 1024) return file;
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    canvas.getContext("2d")?.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.85));
    return blob ?? file;
  } catch {
    return file;
  }
};

const fieldClass =
  "h-12 w-full rounded-[12px] border border-dark/15 bg-white px-4 text-[16px] text-dark outline-none transition-colors placeholder:text-dark/40 focus:border-green focus-visible:ring-2 focus-visible:ring-green/25";
const labelClass = "mb-2 block text-[14px] font-semibold text-dark";

function Segmented<T extends string>({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: readonly { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
}) {
  return (
    <div role="radiogroup" aria-label={label} className="flex rounded-full bg-orange-bg p-1">
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          role="radio"
          aria-checked={value === option.value}
          onClick={() => onChange(option.value)}
          className={cn(
            "h-10 flex-1 rounded-full px-4 text-[14px] font-bold transition-colors",
            value === option.value ? "bg-green text-white" : "text-dark/70 hover:text-dark",
          )}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}

export default function CheckoutForm({
  purpose,
  targetId,
  targetName,
  mode,
  rates,
  withGiftExtras = false,
  className,
  footer,
}: CheckoutFormProps) {
  const t = useTranslations("Checkout");
  const tError = useTranslations("CheckoutError");
  const tOffer = useTranslations("DonateModal");
  const locale = useLocale();
  const getReturnPath = useReturnPath();
  const ids = useId();

  const amountMode = mode.kind === "amount" ? mode : null;
  const giftMode = mode.kind === "gift" ? mode : null;

  const [currency, setCurrency] = useState<DonationCurrency>(amountMode?.currencies[0] ?? "UAH");
  const [schedule, setSchedule] = useState<DonationSchedule>("oneTime");
  const presets = amountMode ? amountMode.presets[currency] : [];
  const [preset, setPreset] = useState<number | null>(
    amountMode ? (amountMode.initialAmount && !presets.includes(amountMode.initialAmount) ? null : (amountMode.initialAmount ?? presets[1] ?? presets[0] ?? null)) : null,
  );
  const [custom, setCustom] = useState(
    amountMode?.initialAmount && !presets.includes(amountMode.initialAmount) ? String(amountMode.initialAmount) : "",
  );
  const [quantity, setQuantity] = useState(1);
  const [name, setName] = useState("");
  const [hideName, setHideName] = useState(false);
  const [email, setEmail] = useState("");
  const [comment, setComment] = useState("");
  const [agreed, setAgreed] = useState(false);
  const [recurringAgreed, setRecurringAgreed] = useState(false);
  const [photo, setPhoto] = useState<{ state: "idle" | "uploading" | "done" | "error"; assetId?: string; preview?: string }>({ state: "idle" });
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState(false);
  const [touched, setTouched] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);

  const typedCustom = Number(custom.replace(",", ".").replace(/\s/g, ""));
  const amount = useMemo(() => {
    if (giftMode) return giftMode.priceUah ? giftMode.priceUah * quantity : Number.isFinite(typedCustom) ? typedCustom : 0;
    if (custom) return Number.isFinite(typedCustom) ? typedCustom : 0;
    return preset ?? 0;
  }, [custom, giftMode, preset, quantity, typedCustom]);
  const chargeCurrency: DonationCurrency = giftMode ? "UAH" : currency;
  const uahEquivalent = chargeCurrency === "UAH" ? amount : Math.round(amount * rates[chargeCurrency]);
  const minAmount = giftMode && !giftMode.priceUah ? giftMode.minAmountUah : 1;
  const isMonthly = Boolean(amountMode?.allowMonthly) && schedule === "monthly";
  const emailValid = !email || EMAIL_PATTERN.test(email.trim());
  const amountValid = Number.isFinite(amount) && amount >= minAmount && Math.round(amount * 100) === amount * 100 && uahEquivalent <= 1_000_000;
  const canPay = amountValid && agreed && emailValid && (!isMonthly || recurringAgreed) && photo.state !== "uploading" && !submitting;

  const onPhoto = async (file: File | undefined) => {
    if (!file) return;
    const preview = URL.createObjectURL(file);
    setPhoto({ state: "uploading", preview });
    try {
      const body = new FormData();
      body.append("photo", await shrinkPhoto(file), file.name.replace(/\.\w+$/, ".jpg"));
      const response = await fetch("/api/donor-photo", { method: "POST", body });
      const data: unknown = await response.json().catch(() => null);
      const assetId = data && typeof data === "object" && "assetId" in data && typeof data.assetId === "string" ? data.assetId : null;
      if (!response.ok || !assetId) throw new Error("upload failed");
      setPhoto({ state: "done", assetId, preview });
    } catch {
      setPhoto({ state: "error" });
    }
  };

  const onSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setTouched(true);
    if (!canPay) return;
    setSubmitting(true);
    setSubmitError(false);
    const fullName = hideName ? undefined : name.trim() || undefined;
    try {
      trackDonationStarted({ value: uahEquivalent, currency: "UAH", purpose, name: targetName, schedule: isMonthly ? "monthly" : "oneTime" });
      trackDonatePaymentStartedClick({ purpose, name: targetName, donorName: fullName, value: uahEquivalent, schedule: isMonthly ? "monthly" : "oneTime" });
      await createCheckout({
        amount,
        currency: chargeCurrency,
        donationTarget: { purpose, targetId, targetName },
        fullName,
        isAnonymous: hideName,
        comment: comment.trim(),
        isAgreed: agreed,
        donationSchedule: isMonthly ? "monthly" : "oneTime",
        isRecurringAgreed: isMonthly && recurringAgreed,
        email: email.trim() || undefined,
        donorPhotoAssetId: photo.state === "done" ? photo.assetId : undefined,
        quantity: giftMode?.priceUah ? quantity : undefined,
        returnPath: getReturnPath(),
      });
    } catch {
      setSubmitError(true);
      setSubmitting(false);
    }
  };

  const money = (value: number, cur: DonationCurrency = chargeCurrency) => formatMoney(value, cur, locale);

  return (
    <form onSubmit={onSubmit} noValidate className={cn("flex flex-col gap-6", className)} data-testid="checkout-form">
      {amountMode ? (
        <fieldset className="flex flex-col gap-4">
          <legend className="sr-only">{t("amountTitle")}</legend>
          {amountMode.allowMonthly ? (
            <Segmented
              label={t("scheduleLabel")}
              value={schedule}
              onChange={setSchedule}
              options={[
                { value: "oneTime", label: t("oneTime") },
                { value: "monthly", label: t("monthly") },
              ]}
            />
          ) : null}
          {amountMode.currencies.length > 1 ? (
            <Segmented
              label={t("currencyLabel")}
              value={currency}
              onChange={(value) => {
                setCurrency(value);
                setPreset(amountMode.presets[value][1] ?? null);
                setCustom("");
              }}
              options={amountMode.currencies.map((code) => ({ value: code, label: `${symbols[code]} ${code}` }))}
            />
          ) : null}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {presets.map((value) => {
              const active = !custom && preset === value;
              return (
                <button
                  key={value}
                  type="button"
                  aria-pressed={active}
                  onClick={() => {
                    setPreset(value);
                    setCustom("");
                  }}
                  className={cn(
                    "numeric-font h-14 rounded-[12px] border font-arial text-[17px] transition-colors",
                    active ? "border-green bg-green text-white" : "border-dark/15 bg-white text-dark hover:border-green",
                  )}
                >
                  {money(value, currency)}
                </button>
              );
            })}
          </div>
          <label className="block">
            <span className={labelClass}>{t("otherAmount")}</span>
            <span className="relative block">
              <input
                inputMode="decimal"
                autoComplete="off"
                value={custom}
                onChange={(event) => setCustom(event.target.value.replace(/[^\d.,\s]/g, ""))}
                placeholder={t("otherAmountPlaceholder")}
                className={cn(fieldClass, "pr-12", custom && "border-green")}
              />
              <span className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-dark/50">{symbols[currency]}</span>
            </span>
          </label>
        </fieldset>
      ) : null}

      {giftMode ? (
        giftMode.priceUah ? (
          <div className="flex items-center justify-between gap-4 rounded-[12px] bg-orange-bg px-4 py-3">
            <span className="text-[14px] font-semibold text-dark">{t("quantity")}</span>
            <span className="flex items-center gap-2">
              <button type="button" aria-label={t("decrease")} disabled={quantity <= 1} onClick={() => setQuantity((q) => Math.max(1, q - 1))} className="h-10 w-10 rounded-full border border-dark/15 bg-white text-[20px] leading-none text-dark disabled:opacity-40">
                −
              </button>
              <output className="numeric-font w-8 text-center font-arial text-[18px]" aria-live="polite">{quantity}</output>
              <button type="button" aria-label={t("increase")} disabled={quantity >= 50} onClick={() => setQuantity((q) => Math.min(50, q + 1))} className="h-10 w-10 rounded-full border border-dark/15 bg-white text-[20px] leading-none text-dark disabled:opacity-40">
                +
              </button>
            </span>
          </div>
        ) : (
          <label className="block">
            <span className={labelClass}>{t("amountTitle")}</span>
            <span className="relative block">
              <input
                inputMode="decimal"
                autoComplete="off"
                value={custom}
                onChange={(event) => setCustom(event.target.value.replace(/[^\d.,\s]/g, ""))}
                placeholder={t("minAmount", { amount: money(giftMode.minAmountUah, "UAH") })}
                className={cn(fieldClass, "pr-12")}
              />
              <span className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-dark/50">₴</span>
            </span>
          </label>
        )
      ) : null}

      <fieldset className="flex flex-col gap-4">
        <legend className="mb-1 font-arial text-[16px] uppercase text-dark">{t("donorTitle")}</legend>
        <label className="block">
          <span className={labelClass}>{t("name")}</span>
          <input
            value={name}
            onChange={(event) => setName(event.target.value.slice(0, 120))}
            disabled={hideName}
            autoComplete="name"
            placeholder={t("namePlaceholder")}
            data-clarity-mask="true"
            className={cn(fieldClass, "disabled:bg-dark/5")}
          />
        </label>
        <CheckBox label={t("hideName")} checked={hideName} onChange={setHideName} labelClassName="text-[14px] leading-[150%] text-dark/85" />
        {withGiftExtras ? (
          <label className="block">
            <span className={labelClass}>{t("email")}</span>
            <input
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value.slice(0, 254))}
              autoComplete="email"
              placeholder={t("emailPlaceholder")}
              aria-invalid={!emailValid}
              aria-describedby={`${ids}-email`}
              data-clarity-mask="true"
              className={cn(fieldClass, !emailValid && "border-red-500")}
            />
            {!emailValid ? (
              <span id={`${ids}-email`} className="mt-1 block text-[13px] text-red-600">{t("emailInvalid")}</span>
            ) : null}
          </label>
        ) : null}
        <label className="block">
          <span className={labelClass}>{t("comment")}</span>
          <textarea
            value={comment}
            onChange={(event) => setComment(event.target.value.slice(0, 500))}
            rows={3}
            placeholder={t("commentPlaceholder")}
            data-clarity-mask="true"
            className={cn(fieldClass, "h-auto resize-none py-3")}
          />
        </label>
        {withGiftExtras ? (
          <div>
            <input
              ref={fileInput}
              id={`${ids}-photo`}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              className="sr-only"
              data-clarity-mask="true"
              onChange={(event) => void onPhoto(event.target.files?.[0])}
            />
            {photo.state === "done" || photo.state === "uploading" ? (
              <div className="flex items-center gap-3 rounded-[12px] border border-dark/10 bg-white p-2 pr-4">
                {photo.preview ? (
                  // eslint-disable-next-line @next/next/no-img-element -- local blob preview
                  <img src={photo.preview} alt="" className="h-12 w-12 rounded-[8px] object-cover" data-clarity-mask="true" />
                ) : null}
                <span className="flex-1 text-[14px] text-dark">{photo.state === "uploading" ? t("photoUploading") : t("photoAdded")}</span>
                <button
                  type="button"
                  className="text-[14px] font-semibold text-green underline underline-offset-4"
                  onClick={() => {
                    setPhoto({ state: "idle" });
                    if (fileInput.current) fileInput.current.value = "";
                  }}
                >
                  {t("photoRemove")}
                </button>
              </div>
            ) : (
              <label htmlFor={`${ids}-photo`} className="flex cursor-pointer items-center gap-3 rounded-[12px] border border-dashed border-dark/25 bg-white px-4 py-3 text-[14px] font-semibold text-dark transition-colors hover:border-green">
                <svg aria-hidden="true" viewBox="0 0 24 24" className="h-5 w-5 text-green" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M4 7h3l2-3h6l2 3h3v12H4z" />
                  <circle cx="12" cy="13" r="3.5" />
                </svg>
                {t("photo")}
              </label>
            )}
            <p className="mt-1 text-[13px] text-dark/60">{photo.state === "error" ? <span className="text-red-600">{t("photoError")}</span> : t("photoHint")}</p>
          </div>
        ) : null}
      </fieldset>

      <div className="flex flex-col gap-3">
        <CheckBox
            labelClassName="text-[14px] leading-[150%] text-dark/85"
          label={<PublicOfferLink text={tOffer("donateAmountSection.secondCheckboxLabel")} />}
          checked={agreed}
          onChange={setAgreed}
          error={touched && !agreed}
          required
        />
        {isMonthly ? (
          <CheckBox
            labelClassName="text-[14px] leading-[150%] text-dark/85"
            label={tError("recurringAgreement", { amount: new Intl.NumberFormat("uk-UA").format(uahEquivalent) })}
            checked={recurringAgreed}
            onChange={setRecurringAgreed}
            error={touched && !recurringAgreed}
            required
          />
        ) : null}
      </div>

      {purpose === "gift" ? <p className="rounded-[12px] bg-orange-bg px-4 py-3 text-[13px] leading-[150%] text-dark/75">{t("giftNote")}</p> : null}

      <div className="flex flex-col gap-2">
        <button
          type="submit"
          disabled={submitting}
          aria-disabled={!canPay}
          className={cn(
            "inline-flex min-h-[56px] w-full items-center justify-center rounded-full bg-green px-6 text-[16px] font-bold uppercase text-white transition-[filter,opacity] hover:brightness-110 active:scale-[0.99]",
            !canPay && "opacity-50",
          )}
        >
          {amountValid
            ? isMonthly
              ? t("payMonthly", { amount: money(amount) })
              : t("pay", { amount: money(amount) })
            : t("pay", { amount: "" }).trim()}
        </button>
        {chargeCurrency !== "UAH" && amountValid ? (
          <p className="text-center text-[13px] text-dark/65">{t("charged", { uah: money(uahEquivalent, "UAH") })}</p>
        ) : null}
        <p className="text-center text-[13px] text-dark/60">{t("secure")}</p>
        {submitError ? (
          <p role="alert" className="text-center text-[14px] font-medium text-red-600">
            {tError("message")}
          </p>
        ) : null}
        {footer}
      </div>
    </form>
  );
}
