import crypto from "node:crypto";

import { NextResponse } from "next/server";

import { createCheckoutRequestSchema } from "@/features/donation/model/schema";
import type { DonationPurpose } from "@/features/donation/model/purpose";
import {
  encryptJson,
  getDonateOrderDocumentId,
  getNextMonthlyPaymentDate,
  moneyToMinor,
} from "@/features/donation/server/wayforpay";
import { getRequiredEnv } from "@/shared/lib/env.server";
import { getExchangeRates, toUah } from "@/shared/lib/exchangeRates.server";
import legacyClient from "@/shared/lib/sanity";
import { getPaymentsClient } from "@/shared/lib/sanity.payments";

import { checkCheckoutRateLimit } from "./rateLimit";

const MAX_REQUEST_BODY_BYTES = 8 * 1024;
const productName = "Charitable donation to Angels of Tails";

const tailQuery = `*[_type == "tail" && _id == $targetId][0]{
  _id,
  "name": coalesce(name.uk, name.en),
  keeping_price
}`;

const collectionQuery = `*[_type == "collection" && _id == $targetId && isActive != false][0]{
  _id,
  "name": coalesce(title.uk, title.en)
}`;

const giftQuery = `*[_type == "gift" && _id == $targetId && isActive != false][0]{
  _id,
  "name": coalesce(title.uk, title.en),
  priceUah,
  allowCustomAmount,
  minAmountUah
}`;

const FOUNDATION_TARGET_NAME = "Підтримка роботи фонду";
const MAX_AMOUNT_UAH = 1_000_000;

type DonationTargetDocument = { _id: string; name?: string; keeping_price?: number };
type GiftDocument = {
  _id: string;
  name?: string;
  priceUah?: number;
  allowCustomAmount?: boolean;
  minAmountUah?: number;
};
type ResolvedDonationTarget = {
  donationTargetId?: string;
  donationTargetName: string;
  collectionId?: string;
  guardianshipAmount?: number;
  gift?: { priceUah?: number; allowCustomAmount: boolean; minAmountUah: number };
};

class AmountMismatchError extends Error {}

const resolveTargetName = (name: unknown) =>
  typeof name === "string" ? name.trim() : "";


class RequestBodyTooLargeError extends Error {}

const readJsonBody = async (request: Request): Promise<unknown> => {
  const contentLength = Number(request.headers.get("content-length"));
  if (Number.isFinite(contentLength) && contentLength > MAX_REQUEST_BODY_BYTES) {
    throw new RequestBodyTooLargeError();
  }

  const body = await request.text();
  if (Buffer.byteLength(body, "utf8") > MAX_REQUEST_BODY_BYTES) {
    throw new RequestBodyTooLargeError();
  }

  return JSON.parse(body);
};

const isExpectedOrigin = (request: Request, baseUrl: string) => {
  const origin = request.headers.get("origin");
  return origin === new URL(baseUrl).origin;
};

const getSafeReturnPath = (value: unknown) =>
  typeof value === "string" &&
  value.startsWith("/") &&
  !value.startsWith("//") &&
  !value.includes("\\")
    ? value
    : "/";

const resolveDonationTarget = async ({
  purpose,
  targetId,
}: {
  purpose: DonationPurpose;
  targetId?: string;
}): Promise<ResolvedDonationTarget | null> => {
  if (purpose === "foundation") {
    return { donationTargetName: FOUNDATION_TARGET_NAME };
  }

  if (purpose === "collection") {
    const collection = await legacyClient.fetch<DonationTargetDocument | null>(collectionQuery, { targetId });
    const donationTargetName = resolveTargetName(collection?.name);
    if (!collection || !donationTargetName) return null;
    return { donationTargetId: collection._id, donationTargetName, collectionId: collection._id };
  }

  if (purpose === "gift") {
    const gift = await legacyClient.fetch<GiftDocument | null>(giftQuery, { targetId });
    const donationTargetName = resolveTargetName(gift?.name);
    if (!gift || !donationTargetName) return null;
    const allowCustomAmount = gift.allowCustomAmount === true;
    const priceUah = typeof gift.priceUah === "number" && gift.priceUah > 0 ? gift.priceUah : undefined;
    if (!allowCustomAmount && !priceUah) return null;
    return {
      donationTargetId: gift._id,
      donationTargetName,
      gift: {
        priceUah,
        allowCustomAmount,
        minAmountUah: typeof gift.minAmountUah === "number" && gift.minAmountUah > 0 ? gift.minAmountUah : 1,
      },
    };
  }

  const target = await legacyClient.fetch<DonationTargetDocument | null>(tailQuery, { targetId });
  const donationTargetName = resolveTargetName(target?.name);
  if (!target || !donationTargetName) return null;

  return {
    donationTargetId: target._id,
    donationTargetName,
    ...(purpose === "tail-guardianship" ? { guardianshipAmount: target.keeping_price } : {}),
  };
};

export async function POST(request: Request) {
  try {
    const merchantAccount = getRequiredEnv("WAYFORPAY_ACCOUNT");
    const merchantSecretKey = getRequiredEnv("WAYFORPAY_SECRET");
    const merchantDomainName = getRequiredEnv("WAYFORPAY_DOMAIN");
    const baseUrl = getRequiredEnv("NEXT_PUBLIC_BASE_URL");

    if (!isExpectedOrigin(request, baseUrl)) {
      return NextResponse.json({ error: "Invalid request origin" }, { status: 403 });
    }

    const rateLimit = checkCheckoutRateLimit(request);
    if (rateLimit.limited) {
      return NextResponse.json(
        { error: "Too many checkout attempts" },
        { status: 429, headers: { "Retry-After": String(rateLimit.retryAfterSeconds) } },
      );
    }

    const parsedBody = createCheckoutRequestSchema.safeParse(await readJsonBody(request));
    if (!parsedBody.success) {
      return NextResponse.json({ error: "Invalid request" }, { status: 400 });
    }

    const {
      amount,
      donationPurpose,
      donationTargetId,
      donationItemDescription,
      fullName,
      isAnonymous,
      comment,
      isAgreed,
      donationSchedule,
      isRecurringAgreed,
      returnPath,
      email,
      donorPhotoAssetId,
      currency: inputCurrency,
      quantity,
    } = parsedBody.data;
    const donationTarget = await resolveDonationTarget({
      purpose: donationPurpose,
      targetId: donationTargetId,
    });
    if (!donationTarget) {
      return NextResponse.json({ error: "Unknown donation target" }, { status: 400 });
    }
    if (donationPurpose === "tail-guardianship") {
      const guardianshipAmount = donationTarget.guardianshipAmount;
      if (
        typeof guardianshipAmount !== "number" ||
        !Number.isFinite(guardianshipAmount) ||
        guardianshipAmount <= 0 ||
        moneyToMinor(guardianshipAmount) !== moneyToMinor(amount)
      ) {
        return NextResponse.json({ error: "Guardianship amount changed" }, { status: 409 });
      }
    }

    // The charge is always in UAH; an amount typed in $ or € is converted at the NBU rate.
    const rates = inputCurrency === "UAH" ? null : await getExchangeRates();
    const chargeAmount = rates ? toUah(amount, inputCurrency, rates) : amount;
    if (chargeAmount < 1 || chargeAmount > MAX_AMOUNT_UAH) {
      return NextResponse.json({ error: "Invalid request" }, { status: 400 });
    }
    if (donationTarget.gift) {
      const { priceUah, allowCustomAmount, minAmountUah } = donationTarget.gift;
      const expected = allowCustomAmount ? null : (priceUah ?? 0) * quantity;
      if (
        (expected !== null && moneyToMinor(expected) !== moneyToMinor(chargeAmount)) ||
        (expected === null && chargeAmount < minAmountUah)
      ) {
        throw new AmountMismatchError();
      }
    }
    const encryptionKey = process.env.PAYMENTS_ENCRYPTION_KEY;
    const donorEmailEncrypted = email && encryptionKey ? encryptJson(email, encryptionKey) : undefined;
    const language = getSafeReturnPath(returnPath).startsWith("/en") ? "EN" : "UA";
    const orderReference = `DONATE_${crypto.randomUUID()}`;
    const orderDate = Math.floor(Date.now() / 1000);
    const safeReturnPath = getSafeReturnPath(returnPath);
    const amountMinor = moneyToMinor(chargeAmount);
    const isMonthly = donationSchedule === "monthly";
    const dateNext = isMonthly ? getNextMonthlyPaymentDate() : undefined;
    const persistedDonationTarget = {
      ...(donationTarget.donationTargetId ? { donationTargetId: donationTarget.donationTargetId } : {}),
      donationTargetName: donationTarget.donationTargetName,
      ...(donationTarget.collectionId ? { collectionId: donationTarget.collectionId } : {}),
    };

    await getPaymentsClient().create({
      _id: getDonateOrderDocumentId(orderReference),
      _type: "donateOrder",
      schemaVersion: 1,
      origin: "checkout",
      orderReference,
      amountMinor,
      expectedAmount: chargeAmount,
      ...(rates ? { inputAmount: amount, inputCurrency, exchangeRate: rates[inputCurrency as "USD" | "EUR"] } : {}),
      ...(donationPurpose === "gift" ? { quantity } : {}),
      ...(donorEmailEncrypted ? { donorEmailEncrypted } : {}),
      ...(donorPhotoAssetId ? { donorPhotoAssetId } : {}),
      currency: "UAH",
      productName,
      productCount: 1,
      paymentType: donationSchedule,
      orderDate,
      donationPurpose,
      ...persistedDonationTarget,
      ...(donationItemDescription ? { donationItemDescription } : {}),
      donationEmailEnabled: true,
      returnPath: safeReturnPath,
      comment,
      isAgreed,
      isRecurringAgreed,
      ...(isMonthly
        ? {
            regularMode: "monthly",
            regularAmountMinor: amountMinor,
            regularNextPaymentDate: dateNext,
          }
        : {}),
      isAnonymous,
      ...(!isAnonymous && fullName ? { donorFullName: fullName } : {}),
      wantNotifications: false,
      createdAt: new Date().toISOString(),
      paymentStatus: "created",
      callbackDeliveryCount: 0,
    });

    const signatureString = [
      merchantAccount,
      merchantDomainName,
      orderReference,
      orderDate,
      chargeAmount,
      "UAH",
      productName,
      "1",
      chargeAmount,
    ].join(";");
    const merchantSignature = crypto
      .createHmac("md5", merchantSecretKey)
      .update(signatureString)
      .digest("hex");

    return NextResponse.json({
      merchantAccount,
      merchantDomainName,
      merchantSignature,
      orderReference,
      orderDate,
      amount: chargeAmount,
      currency: "UAH",
      language,
      ...(email ? { clientEmail: email } : {}),
      productName: [productName],
      productPrice: [chargeAmount],
      productCount: [1],
      returnUrl: `${baseUrl}/api/wayforpay/return`,
      serviceUrl: `${baseUrl}/api/wayforpay/callback`,
      ...(isMonthly
        ? {
            regularMode: "monthly",
            regularBehavior: "preset",
            regularOn: 1,
            regularAmount: chargeAmount,
            dateNext,
            paymentSystems: "card;googlePay;applePay",
          }
        : {}),
    });
  } catch (error) {
    if (error instanceof AmountMismatchError) {
      return NextResponse.json({ error: "Gift price changed" }, { status: 409 });
    }
    if (error instanceof RequestBodyTooLargeError) {
      return NextResponse.json({ error: "Request body is too large" }, { status: 413 });
    }
    if (error instanceof SyntaxError) {
      return NextResponse.json({ error: "Invalid request" }, { status: 400 });
    }
    if (error instanceof Error && error.message.startsWith("Missing required environment variable:")) {
      return NextResponse.json({ error: "Payment is not configured" }, { status: 503 });
    }

    console.error("WayForPay checkout failed");
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
