import { describe, expect, it } from "vitest";

import { formatIban, parseRequisites } from "./requisites";

describe("parseRequisites", () => {
  it("normalizes valid fields and drops malformed ones", () => {
    const parsed = parseRequisites({
      edrpou: "4512 3456",
      iban: "ua21 3052 9900 0002 6001 2345 6789 0",
      swift: "pbanua2x",
      bankName: "  АТ КБ «ПриватБанк» ",
      ibanUsd: "UA12",
      nonProfitStatus: "Включено до Реєстру неприбуткових установ, ознака 0036",
    });
    expect(parsed).toMatchObject({
      edrpou: "45123456",
      iban: "UA213052990000026001234567890",
      swift: "PBANUA2X",
      bankName: "АТ КБ «ПриватБанк»",
      ibanUsd: null,
    });
    expect(formatIban(parsed.iban!)).toBe("UA21 3052 9900 0002 6001 2345 6789 0");
  });

  it("returns empty requisites for missing settings", () => {
    expect(parseRequisites(null)).toEqual({
      edrpou: null, iban: null, bankName: null, ibanUsd: null, ibanEur: null, swift: null, nonProfitStatus: null,
    });
  });
});
