import { describe, expect, it } from "vitest";

import imageLoader from "./imageLoader";

describe("image loader", () => {
  it("sends Sanity pictures to the Sanity CDN with the asked width", () => {
    const url = new URL(imageLoader({ src: "https://cdn.sanity.io/images/p/production/abc-656x536.webp", width: 640 }));
    expect(url.host).toBe("cdn.sanity.io");
    expect(url.searchParams.get("w")).toBe("640");
    expect(url.searchParams.get("auto")).toBe("format");
    expect(url.searchParams.get("fit")).toBe("max");
  });

  it("keeps a preset crop's aspect ratio when resizing", () => {
    const src = "https://cdn.sanity.io/images/p/production/abc-576x1280.jpg?rect=0,400,576,480&w=600&h=500&fit=crop&auto=format";
    const url = new URL(imageLoader({ src, width: 480, quality: 90 }));
    expect(url.searchParams.get("w")).toBe("480");
    expect(url.searchParams.get("h")).toBe("400");
    expect(url.searchParams.get("fit")).toBe("crop");
    expect(url.searchParams.get("rect")).toBe("0,400,576,480");
    expect(url.searchParams.get("q")).toBe("90");
  });

  it("never asks Sanity for more pixels than the original or the crop has", () => {
    const full = new URL(imageLoader({ src: "https://cdn.sanity.io/images/p/production/abc-705x580.png?w=1400&h=1152&fit=crop", width: 1920 }));
    expect(full.searchParams.get("w")).toBe("705");
    expect(full.searchParams.get("h")).toBe("580");
    const cropped = new URL(imageLoader({ src: "https://cdn.sanity.io/images/p/production/abc-576x1280.jpg?rect=0,400,576,480&w=600&h=500&fit=crop", width: 1200 }));
    expect(cropped.searchParams.get("w")).toBe("576");
    expect(cropped.searchParams.get("h")).toBe("480");
  });

  it("serves files from /public directly, never through /_next/image", () => {
    expect(imageLoader({ src: "/images/logo.webp", width: 64 })).toBe("/images/logo.webp?w=64");
  });
});
