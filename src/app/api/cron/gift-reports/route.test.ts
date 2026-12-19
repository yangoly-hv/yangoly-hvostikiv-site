import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
const mocks = vi.hoisted(() => ({ draft: vi.fn() }));
vi.mock("@/features/gifts/server/giftReports", () => ({ draftLastGiftReport: mocks.draft }));

import { GET } from "./route";

const call = (auth?: string) =>
  GET(new Request("https://example.org/api/cron/gift-reports", { headers: auth ? { authorization: auth } : {} }));

describe("GET /api/cron/gift-reports", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    process.env.CRON_SECRET = "test-cron-secret";
    mocks.draft.mockResolvedValue({ status: "too-early" });
  });

  it("reports: rejects calls without the cron secret", async () => {
    expect((await call()).status).toBe(401);
    expect((await call("Bearer wrong")).status).toBe(401);
    expect(mocks.draft).not.toHaveBeenCalled();
  });

  it("reports: drafts the report for an authorised cron call", async () => {
    const response = await call("Bearer test-cron-secret");
    expect(response.status).toBe(200);
    expect(mocks.draft).toHaveBeenCalledWith(expect.stringMatching(/^\d{4}-\d{2}-\d{2}$/));
  });
});
