import { afterEach, describe, expect, it, vi } from "vitest";

import { DEFAULT_CLARITY_ID, parseClarityId } from "@/shared/lib/clarityId";

import Clarity from "./Clarity";

describe("Microsoft Clarity", () => {
  afterEach(() => vi.unstubAllEnvs());

  it("clarity: renders the tag with the project id when it is set", () => {
    vi.stubEnv("NEXT_PUBLIC_CLARITY_ID", "abc123xyz");
    const element = Clarity() as unknown as { props: { children: string; id: string } };
    expect(element.props.id).toBe("microsoft-clarity");
    expect(element.props.children).toContain('"clarity","script","abc123xyz"');
  });

  it("clarity: falls back to the fund project when the env id is missing or invalid", () => {
    for (const value of ["", "bad id\");alert(1)//"]) {
      vi.stubEnv("NEXT_PUBLIC_CLARITY_ID", value);
      const element = Clarity() as unknown as { props: { children: string } };
      expect(element.props.children).toContain(`"clarity","script","${DEFAULT_CLARITY_ID}"`);
    }
    expect(parseClarityId("bad id\");alert(1)//")).toBeNull();
  });
});
