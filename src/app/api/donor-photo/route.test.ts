import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ upload: vi.fn(), getRequiredEnv: vi.fn() }));
vi.mock("@/shared/lib/env.server", () => ({ getRequiredEnv: mocks.getRequiredEnv }));
vi.mock("@/shared/lib/sanity", () => ({ default: { assets: { upload: mocks.upload } } }));

import { resetDonorPhotoRateLimitForTests, sniffImageType } from "./guards";
import { POST } from "./route";

const jpeg = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3, 4]);

const upload = (bytes: Uint8Array<ArrayBuffer>, origin = "https://example.org") => {
  const form = new FormData();
  form.append("photo", new File([bytes], "me.jpg", { type: "image/jpeg" }));
  return new Request("https://example.org/api/donor-photo", { method: "POST", body: form, headers: { origin } });
};

describe("POST /api/donor-photo", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    resetDonorPhotoRateLimitForTests();
    mocks.getRequiredEnv.mockReturnValue("https://example.org");
    mocks.upload.mockResolvedValue({ _id: "image-abc123-800x600-jpg" });
  });

  it("uploads a real image and returns its asset id", async () => {
    const response = await POST(upload(jpeg));
    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toEqual({ assetId: "image-abc123-800x600-jpg" });
    expect(mocks.upload).toHaveBeenCalledWith("image", expect.any(Buffer), expect.objectContaining({ contentType: "image/jpeg", source: expect.objectContaining({ name: "donor-upload" }) }));
  });

  it("rejects a non-image disguised as jpeg and a foreign origin", async () => {
    expect((await POST(upload(new Uint8Array(new TextEncoder().encode("<svg onload=x>"))))).status).toBe(415);
    expect((await POST(upload(jpeg, "https://evil.example"))).status).toBe(403);
    expect(mocks.upload).not.toHaveBeenCalled();
  });

  it("sniffs png and webp signatures", () => {
    expect(sniffImageType(new Uint8Array([0x89, 0x50, 0x4e, 0x47]))).toBe("image/png");
    expect(sniffImageType(new TextEncoder().encode("RIFF0000WEBP"))).toBe("image/webp");
  });
});

describe("cleanupDonorPhotos", () => {
  it("effects: deletes only unreferenced donor uploads older than 48 hours", async () => {
    const fetch = vi.fn().mockResolvedValue(["image-a-1x1-jpg", "image-b-1x1-jpg"]);
    const del = vi.fn();
    const commit = vi.fn().mockResolvedValue({});
    vi.doMock("@/shared/lib/sanity", () => ({ default: { fetch, transaction: () => ({ delete: del, commit }) } }));
    vi.resetModules();
    const { cleanupDonorPhotos, orphanDonorPhotosQuery } = await import("./cleanup");

    await expect(cleanupDonorPhotos(Date.parse("2026-12-19T12:00:00Z"))).resolves.toBe(2);
    expect(orphanDonorPhotosQuery).toContain('source.name == "donor-upload"');
    expect(orphanDonorPhotosQuery).toContain("count(*[references(^._id)]) == 0");
    expect(fetch).toHaveBeenCalledWith(orphanDonorPhotosQuery, { before: "2026-12-17T12:00:00.000Z" });
    expect(del).toHaveBeenCalledTimes(2);
  });
});
