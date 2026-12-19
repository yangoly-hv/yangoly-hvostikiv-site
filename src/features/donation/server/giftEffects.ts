import "server-only";

import crypto from "node:crypto";

import type { DonateOrder, PaymentOccurrence } from "@/shared/types/payment";
import { getExchangeRates } from "@/shared/lib/exchangeRates.server";

import type { EncryptedValue } from "./wayforpay";

export const DEFAULT_BOARD_THRESHOLD_USD = 100;
const STUDIO_URL = "https://yangoly-admin.vercel.app/content";

type BoardSettings = {
  thresholdUsd: number;
  telegramChatIds: string[];
};

export const giftPurchaseId = (occurrenceId: string) => `giftPurchase.${occurrenceId}`;

/** Chat ids from the Studio field, separated by commas, spaces or new lines. */
export const parseChatIds = (value: unknown): string[] =>
  typeof value === "string"
    ? value
        .split(/[\s,;]+/)
        .map((id) => id.trim())
        .filter((id) => /^-?\d{3,20}$/.test(id))
    : [];

const loadBoardSettings = async (): Promise<BoardSettings> => {
  const { default: legacyClient } = await import("@/shared/lib/sanity");
  const settings = await legacyClient.fetch<{ boardThresholdUsd?: unknown; managerTelegramChatIds?: unknown } | null>(
    `*[_type == "siteSettings" && _id == "siteSettings"][0]{ boardThresholdUsd, managerTelegramChatIds }`,
  );
  const threshold = Number(settings?.boardThresholdUsd);
  const fromStudio = parseChatIds(settings?.managerTelegramChatIds);
  return {
    thresholdUsd: Number.isFinite(threshold) && threshold > 0 ? threshold : DEFAULT_BOARD_THRESHOLD_USD,
    telegramChatIds: fromStudio.length ? fromStudio : parseChatIds(process.env.TELEGRAM_MANAGER_CHAT_ID),
  };
};

/** Hryvnia threshold for "big" gifts and donations, from the dollar value set in the Studio. */
export const getBigAmountThresholdUah = async () => {
  const [{ thresholdUsd }, rates] = await Promise.all([loadBoardSettings(), getExchangeRates()]);
  return Math.round(thresholdUsd * rates.USD);
};

/**
 * An approved gift payment becomes a purchase in the Studio queue ("Нові покупки").
 * The manager confirms it there; only confirmed purchases reach the site.
 */
export const applyGiftPurchase = async (
  order: DonateOrder,
  occurrence: PaymentOccurrence,
  targetStatus: "approved" | "reversed",
) => {
  if (order.donationPurpose !== "gift" || !order.donationTargetId) return;
  const [{ default: legacyClient }, { revalidateTag }] = await Promise.all([
    import("@/shared/lib/sanity"),
    import("next/cache"),
  ]);
  const id = giftPurchaseId(occurrence.occurrenceId);
  const existing = await legacyClient.fetch<{ _id: string; status?: string } | null>(
    `*[_type == "giftPurchase" && _id == $id][0]{ _id, status }`,
    { id },
  );

  if (targetStatus === "reversed") {
    if (existing && existing.status !== "reversed") {
      await legacyClient.patch(id).set({ status: "reversed", updatedAt: new Date().toISOString() }).commit();
      revalidateTag("gifts:board", { expire: 0 });
    }
    return;
  }
  if (existing) return;

  const amountUah = occurrence.amountMinor / 100;
  const thresholdUah = await getBigAmountThresholdUah();
  const donorName = order.isAnonymous ? undefined : order.donorFullName?.trim() || undefined;
  const now = new Date().toISOString();

  await legacyClient.createIfNotExists({
    _id: id,
    _type: "giftPurchase",
    orderReference: order.orderReference,
    occurrenceId: occurrence.occurrenceId,
    gift: { _type: "reference", _ref: order.donationTargetId, _weak: true },
    giftTitle: order.donationTargetName,
    quantity: order.quantity ?? 1,
    amountUah,
    ...(order.inputCurrency && order.inputCurrency !== "UAH"
      ? { inputAmount: order.inputAmount, inputCurrency: order.inputCurrency }
      : {}),
    isAnonymous: order.isAnonymous === true,
    ...(donorName ? { donorName } : {}),
    ...(order.comment?.trim() ? { comment: order.comment.trim() } : {}),
    ...(order.donorPhotoAssetId
      ? { donorPhoto: { _type: "image", asset: { _type: "reference", _ref: order.donorPhotoAssetId } } }
      : {}),
    isBig: amountUah >= thresholdUah,
    status: "new",
    paidAt: occurrence.lastProviderProcessingAt ?? now,
    createdAt: now,
  });
};

export const decryptJson = (value: EncryptedValue, base64Key: string): unknown => {
  const key = Buffer.from(base64Key, "base64");
  const decipher = crypto.createDecipheriv("aes-256-gcm", key, Buffer.from(value.iv, "base64"));
  decipher.setAuthTag(Buffer.from(value.authTag, "base64"));
  const plaintext = Buffer.concat([decipher.update(Buffer.from(value.ciphertext, "base64")), decipher.final()]);
  return JSON.parse(plaintext.toString("utf8"));
};

const escapeHtml = (value: string) =>
  value.replace(/[&<>]/g, (character) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" })[character]!);

const formatUah = (amount: number) => `${new Intl.NumberFormat("uk-UA").format(amount)} ₴`;

export const buildManagerMessage = ({
  order,
  amountUah,
  usdRate,
  isBig,
  email,
  occurrenceId,
}: {
  order: DonateOrder;
  amountUah: number;
  usdRate: number;
  isBig: boolean;
  email?: string;
  occurrenceId: string;
}) => {
  const isGift = order.donationPurpose === "gift";
  const donor = order.isAnonymous || !order.donorFullName?.trim() ? "Анонімно" : order.donorFullName.trim();
  const usd = Math.round(amountUah / usdRate);
  const lines = [
    isGift ? `🛒 <b>Новий подарунок${isBig ? " · великий" : ""}</b>` : "💛 <b>Великий донат на сайті</b>",
    escapeHtml(order.donationTargetName ?? ""),
    ...(isGift && (order.quantity ?? 1) > 1 ? [`Кількість: ${order.quantity}`] : []),
    `Сума: <b>${formatUah(amountUah)}</b> (≈ $${usd})`,
    `Донор: ${escapeHtml(donor)}`,
    ...(email ? [escapeHtml(email)] : []),
    ...(order.comment?.trim() ? [`Коментар: «${escapeHtml(order.comment.trim())}»`] : []),
    ...(isGift
      ? [`<a href="${STUDIO_URL}/intent/edit/id=${giftPurchaseId(occurrenceId)};type=giftPurchase">Відкрити в адмінці</a>`]
      : []),
  ];
  return lines.filter(Boolean).join("\n");
};

/**
 * Telegram notice to the fund's manager: every gift, and any other site
 * donation at or above the board threshold. Quietly skipped until the bot
 * token and a chat id are set.
 */
export const notifyManager = async (order: DonateOrder, occurrence: PaymentOccurrence) => {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  const [settings, rates] = await Promise.all([loadBoardSettings(), getExchangeRates()]);
  const amountUah = occurrence.amountMinor / 100;
  const thresholdUah = Math.round(settings.thresholdUsd * rates.USD);
  const isBig = amountUah >= thresholdUah;
  if (order.donationPurpose !== "gift" && !isBig) return "skipped";
  if (!token || settings.telegramChatIds.length === 0) return "not-configured";

  const key = process.env.PAYMENTS_ENCRYPTION_KEY;
  let email: string | undefined;
  if (order.donorEmailEncrypted && key) {
    try {
      const value = decryptJson(order.donorEmailEncrypted, key);
      email = typeof value === "string" ? value : undefined;
    } catch {
      email = undefined;
    }
  }
  const text = buildManagerMessage({
    order,
    amountUah,
    usdRate: rates.USD,
    isBig,
    email,
    occurrenceId: occurrence.occurrenceId,
  });

  for (const chatId of settings.telegramChatIds) {
    const response = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ chat_id: chatId, text, parse_mode: "HTML", disable_web_page_preview: true }),
      signal: AbortSignal.timeout(8000),
    });
    if (!response.ok) throw new Error("TELEGRAM_SEND_FAILED");
  }
  return "sent";
};
