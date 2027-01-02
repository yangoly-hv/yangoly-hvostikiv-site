import Link from "next/link";
import { Raleway, Unbounded } from "next/font/google";

import { outlineButtonClassName, primaryButtonClassName } from "@/modules/Collections/buttonStyles";

import "./globals.css";

const raleway = Raleway({ variable: "--font-raleway", subsets: ["latin", "cyrillic"] });
const unbounded = Unbounded({ variable: "--font-unbounded", subsets: ["latin", "cyrillic"] });

// 404 for paths rendered on demand outside the locale layout. The in-layout version
// with the header and footer is [locale]/not-found.tsx.
export default function RootNotFound() {
  return (
    <html lang="uk" className={`${raleway.variable} ${unbounded.variable}`}>
      <body className="font-raleway">
        <main className="site-container section-y flex min-h-screen flex-col items-center justify-center gap-[var(--stack-sm)] text-center text-dark">
          <Link href="/uk" aria-label="Янголи Хвостиків — на головну" className="mb-[var(--stack-sm)]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/images/logo.webp" alt="" width={96} height={96} />
          </Link>
          <p className="text-[16px] font-semibold uppercase tracking-wide text-dark/60">404</p>
          <h1 className="page-title">Сторінку не знайдено</h1>
          <p className="max-w-[560px] text-[16px] leading-[150%] text-dark/75 lg:text-[18px]">
            Можливо, посилання застаріло або сторінку перенесли. Почніть з головної або подивіться хвостиків, які шукають дім.
          </p>
          <p className="text-[14px] text-dark/60" lang="en">
            Page not found. <Link className="underline" href="/en">Go to the home page</Link>.
          </p>
          <div className="mt-[var(--stack-sm)] flex flex-wrap justify-center gap-3">
            <Link href="/uk" className={primaryButtonClassName}>На головну</Link>
            <Link href="/uk/tails" className={outlineButtonClassName}>Хвостики</Link>
          </div>
        </main>
      </body>
    </html>
  );
}
