export const formatUah = (amount: number, locale: string) =>
  `${new Intl.NumberFormat(locale === "en" ? "en-US" : "uk-UA", { maximumFractionDigits: 0 }).format(amount)} ₴`;

export const formatUsd = (amount: number) => `$${new Intl.NumberFormat("en-US").format(amount)}`;
