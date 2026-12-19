import crypto from "node:crypto";

const WINDOW_MS = 10 * 60 * 1000;
const MAX_UPLOADS_PER_WINDOW = 6;
const buckets = new Map<string, { startedAt: number; count: number }>();

export const resetDonorPhotoRateLimitForTests = () => buckets.clear();

const clientKey = (request: Request) => {
  const address =
    request.headers.get("x-real-ip")?.split(",")[0]?.trim() ||
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    "unknown";
  return crypto.createHash("sha256").update(address).digest("hex");
};

export const isLimited = (request: Request, now = Date.now()) => {
  for (const [key, bucket] of buckets) if (now - bucket.startedAt >= WINDOW_MS) buckets.delete(key);
  const key = clientKey(request);
  const bucket = buckets.get(key);
  if (!bucket) {
    buckets.set(key, { startedAt: now, count: 1 });
    return false;
  }
  bucket.count += 1;
  return bucket.count > MAX_UPLOADS_PER_WINDOW;
};

/** Checks the real file signature, not only the browser-declared type. */
export const sniffImageType = (bytes: Uint8Array) => {
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return "image/jpeg";
  if (bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47) return "image/png";
  if (
    bytes[0] === 0x52 && bytes[1] === 0x49 && bytes[2] === 0x46 && bytes[3] === 0x46 &&
    bytes[8] === 0x57 && bytes[9] === 0x45 && bytes[10] === 0x42 && bytes[11] === 0x50
  ) {
    return "image/webp";
  }
  return null;
};

