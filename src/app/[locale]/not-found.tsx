import { getLocale } from "next-intl/server";

import { Link } from "@/i18n/navigation";
import { outlineButtonClassName, primaryButtonClassName } from "@/modules/Collections/buttonStyles";

// Rendered inside the locale layout, so a missing page keeps the site header,
// footer and navigation instead of Next's bare English 404.
export default async function NotFound() {
  const uk = (await getLocale()) === "uk";

  return (
    <section className="site-container section-y flex min-h-[55vh] flex-col items-center justify-center gap-[var(--stack-sm)] text-center text-dark">
      <p className="text-[16px] font-semibold uppercase tracking-wide text-dark/60" data-meta>
        404
      </p>
      <h1 className="page-title">{uk ? "Сторінку не знайдено" : "Page not found"}</h1>
      <p className="max-w-[560px] text-[16px] leading-[150%] text-dark/75 lg:text-[18px]">
        {uk
          ? "Можливо, посилання застаріло або сторінку перенесли. Почніть з головної або подивіться хвостиків, які шукають дім."
          : "The link may be outdated or the page has moved. Start from the home page or meet the tails looking for a home."}
      </p>
      <div className="mt-[var(--stack-sm)] flex flex-wrap justify-center gap-3">
        <Link href="/" className={primaryButtonClassName}>
          {uk ? "На головну" : "Home page"}
        </Link>
        <Link href="/tails" className={outlineButtonClassName}>
          {uk ? "Хвостики" : "Tails"}
        </Link>
      </div>
    </section>
  );
}
