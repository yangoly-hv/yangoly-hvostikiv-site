/** Today in Kyiv as YYYY-MM-DD. A fundraiser stays on the site through its end date. */
export const kyivToday = (now = new Date()): string =>
  new Intl.DateTimeFormat("en-CA", {
    timeZone: "Europe/Kyiv",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);

const isIsoDate = (value: string) => /^\d{4}-\d{2}-\d{2}$/.test(value);

/** Active = not ended yet; the end date itself is still an active day. */
export const isOnOrAfterToday = (endDate: string | null | undefined, today: string) =>
  !endDate || !isIsoDate(endDate) || endDate >= today;

/** "31 грудня" / "December 31", with the year only when it differs from today's. */
export const formatEndDate = (endDate: string, locale: "uk" | "en", today: string) => {
  if (!isIsoDate(endDate)) return endDate;
  const year = Number(endDate.slice(0, 4));
  const month = Number(endDate.slice(5, 7));
  const day = Number(endDate.slice(8, 10));
  const date = new Date(Date.UTC(year, month - 1, day, 12));
  const showYear = endDate.slice(0, 4) !== today.slice(0, 4);

  return new Intl.DateTimeFormat(locale === "uk" ? "uk-UA" : "en-US", {
    day: "numeric",
    month: "long",
    ...(showYear ? { year: "numeric" } : {}),
    timeZone: "UTC",
  })
    .format(date)
    .replace(/\s?р\.$/, "");
};
