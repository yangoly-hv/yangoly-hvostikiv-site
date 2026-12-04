import { describe, expect, it } from "vitest";

import { formatEndDate, isOnOrAfterToday, kyivToday } from "./kyivDate";
import { firstParagraph, mapCollection } from "./mapCollection";

describe("kyivToday", () => {
  it("uses the Kyiv calendar day, not UTC", () => {
    // 22:30 UTC on 31 Dec is already 1 Jan in Kyiv (UTC+2).
    expect(kyivToday(new Date("2026-12-31T22:30:00Z"))).toBe("2027-01-01");
    expect(kyivToday(new Date("2026-12-31T21:30:00Z"))).toBe("2026-12-31");
  });
});

describe("isOnOrAfterToday", () => {
  it("keeps a fundraiser through its end date", () => {
    expect(isOnOrAfterToday("2026-12-31", "2026-12-31")).toBe(true);
    expect(isOnOrAfterToday("2026-12-31", "2027-01-01")).toBe(false);
    expect(isOnOrAfterToday(null, "2027-01-01")).toBe(true);
  });
});

describe("formatEndDate", () => {
  it("omits the year within the current year", () => {
    expect(formatEndDate("2026-12-31", "uk", "2026-12-04")).toBe("31 грудня");
    expect(formatEndDate("2026-12-31", "en", "2026-12-04")).toBe("December 31");
  });

  it("adds the year when it differs", () => {
    expect(formatEndDate("2027-01-15", "uk", "2026-12-04")).toBe("15 січня 2027");
  });
});

describe("mapCollection", () => {
  const description = [
    { _type: "block", children: [{ text: "" }] },
    { _type: "block", children: [{ text: "Збираємо кошти " }, { text: "на корм." }] },
    { _type: "block", children: [{ text: "Дякуємо!" }] },
  ];

  it("joins opening paragraphs into a short summary, skipping empty ones", () => {
    expect(firstParagraph(description)).toBe("Збираємо кошти на корм. Дякуємо!");
  });

  it("stops once the summary is long enough", () => {
    const long = "А".repeat(200);
    expect(
      firstParagraph([
        { _type: "block", children: [{ text: long }] },
        { _type: "block", children: [{ text: "Друге" }] },
      ]),
    ).toBe(long);
  });

  it("falls back to Ukrainian and normalises jar links", () => {
    const result = mapCollection(
      {
        _id: "c1",
        slug: "korm",
        title: { uk: "Збір на корм" },
        description: { uk: description },
        amount: 70635,
        amountCollected: null,
        monobankJarUrl: "send.monobank.ua/jar/9pMevwa15G",
        monobankLongJarId: "https://example.org/not-an-id",
        endDate: "2026-12-31",
      },
      "en",
      null,
    );

    expect(result).toMatchObject({
      anchor: "korm",
      title: "Збір на корм",
      goal: 70635,
      collected: 0,
      jarUrl: "https://send.monobank.ua/jar/9pMevwa15G",
      longJarId: null,
      endDate: "2026-12-31",
    });
  });
});
