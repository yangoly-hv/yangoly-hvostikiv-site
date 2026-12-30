import crypto from "node:crypto";

import { NextResponse } from "next/server";

import { getRequiredEnv } from "@/shared/lib/env.server";

import { isLimited, sniffImageType } from "./guards";

export const dynamic = "force-dynamic";

const MAX_BYTES = 4 * 1024 * 1024;
const ALLOWED_TYPES = new Map([
  ["image/jpeg", "jpg"],
  ["image/png", "png"],
  ["image/webp", "webp"],
]);
/**
 * A donor's own photo for the thank-you board. It is uploaded before payment,
 * stays invisible until the manager confirms the purchase, and unused uploads
 * are deleted by the daily cleanup cron.
 */
export async function POST(request: Request) {
  try {
    const baseUrl = getRequiredEnv("NEXT_PUBLIC_BASE_URL");
    if (request.headers.get("origin") !== new URL(baseUrl).origin) {
      return NextResponse.json({ error: "Invalid request origin" }, { status: 403 });
    }
    if (Number(request.headers.get("content-length")) > MAX_BYTES + 64 * 1024) {
      return NextResponse.json({ error: "File is too large" }, { status: 413 });
    }
    if (isLimited(request)) {
      return NextResponse.json({ error: "Too many uploads" }, { status: 429 });
    }

    const form = await request.formData().catch(() => null);
    const file = form?.get("photo");
    if (!(file instanceof File)) {
      return NextResponse.json({ error: "Invalid request" }, { status: 400 });
    }
    if (file.size === 0 || file.size > MAX_BYTES) {
      return NextResponse.json({ error: "File is too large" }, { status: 413 });
    }
    const bytes = new Uint8Array(await file.arrayBuffer());
    const type = sniffImageType(bytes);
    const extension = type ? ALLOWED_TYPES.get(type) : undefined;
    if (!type || !extension) {
      return NextResponse.json({ error: "Unsupported file type" }, { status: 415 });
    }

    const { default: legacyClient } = await import("@/shared/lib/sanity");
    const asset = await legacyClient.assets.upload("image", Buffer.from(bytes), {
      filename: `donor-${crypto.randomUUID()}.${extension}`,
      contentType: type,
      source: { name: "donor-upload", id: crypto.randomUUID() },
    });

    return NextResponse.json({ assetId: asset._id });
  } catch (error) {
    if (error instanceof Error && error.message.startsWith("Missing required environment variable:")) {
      return NextResponse.json({ error: "Upload is not configured" }, { status: 503 });
    }
    console.error("Donor photo upload failed");
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
