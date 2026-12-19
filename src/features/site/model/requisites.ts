/** Fund legal name as it appears in the public offer. */
export const FUND_LEGAL_NAME = {
  uk: "Благодійна організація «Благодійний фонд «Янголи Хвостиків»",
  en: "Charitable Organization “Charitable Foundation Angels of Tails”",
} as const;

export type RequisitesFields = {
  edrpou?: string | null;
  iban?: string | null;
  bankName?: string | null;
  ibanUsd?: string | null;
  ibanEur?: string | null;
  swift?: string | null;
  nonProfitStatus?: string | null;
};

export type Requisites = {
  edrpou: string | null;
  iban: string | null;
  bankName: string | null;
  ibanUsd: string | null;
  ibanEur: string | null;
  swift: string | null;
  nonProfitStatus: string | null;
};

const clean = (value: unknown, max = 160) => {
  if (typeof value !== "string") return null;
  const text = value.replace(/\s+/g, " ").trim();
  return text && text.length <= max ? text : null;
};

/** Ukrainian IBANs: UA + 27 digits. Spaces are allowed in the Studio and dropped here. */
export const normalizeIban = (value: unknown) => {
  const compact = typeof value === "string" ? value.replace(/\s+/g, "").toUpperCase() : "";
  return /^UA\d{27}$/.test(compact) ? compact : null;
};

/** IBAN in groups of four for reading. */
export const formatIban = (iban: string) => iban.replace(/(.{4})/g, "$1 ").trim();

export const parseRequisites = (fields: RequisitesFields | null | undefined): Requisites => {
  const edrpou = typeof fields?.edrpou === "string" ? fields.edrpou.replace(/\D/g, "") : "";
  const swift = typeof fields?.swift === "string" ? fields.swift.replace(/\s+/g, "").toUpperCase() : "";
  return {
    edrpou: /^\d{8}$/.test(edrpou) ? edrpou : null,
    iban: normalizeIban(fields?.iban),
    bankName: clean(fields?.bankName),
    ibanUsd: normalizeIban(fields?.ibanUsd),
    ibanEur: normalizeIban(fields?.ibanEur),
    swift: /^[A-Z0-9]{8}([A-Z0-9]{3})?$/.test(swift) ? swift : null,
    nonProfitStatus: clean(fields?.nonProfitStatus, 240),
  };
};

export const hasBankDetails = (requisites: Requisites) =>
  Boolean(requisites.iban || requisites.ibanUsd || requisites.ibanEur);
