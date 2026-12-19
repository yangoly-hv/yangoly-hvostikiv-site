import { afterEach, describe, expect, it, vi } from "vitest";

import { parseClarityId } from "@/shared/lib/clarityId";

import Clarity from "./Clarity";

describe("Microsoft Clarity", () => {
  afterEach(() => vi.unstubAllEnvs());

  it("clarity: renders the tag with the project id when it is set", () => {
    vi.stubEnv("NEXT_PUBLIC_CLARITY_ID", "abc123xyz");
    const element = Clarity() as unknown as { props: { children: string; id: string } };
    expect(element.props.id).toBe("microsoft-clarity");
    expect(element.props.children).toContain('"clarity","script","abc123xyz"');
  });

  it("clarity: renders nothing without a valid id", () => {
    vi.stubEnv("NEXT_PUBLIC_CLARITY_ID", "");
    expect(Clarity()).toBeNull();
    expect(parseClarityId("bad id\");alert(1)//")).toBeNull();
  });
});
