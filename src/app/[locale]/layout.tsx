import type { Metadata } from "next";
import { Ranga, Raleway, Unbounded } from "next/font/google";
import { preconnect } from "react-dom";
import { hasLocale, NextIntlClientProvider } from "next-intl";
import { getMessages, setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import Header from "@/modules/Header/Header";
import Footer from "@/modules/Footer/Footer";
import ModalProvider from "@/providers/ModalProvider";
import { LocaleLayoutProps, LocalePageParams } from "@/shared/types";
import PaymentReturnClient from "@/shared/components/PaymentReturnHandler/PaymentReturnClient";
import { locales } from "@/shared/config/site";
import { getPageMetadata } from "@/shared/lib/metadata";
import { getOrganizationSchema } from "@/shared/lib/structuredData";
import JsonLd from "@/shared/components/JsonLd";
import GoogleTagManager from "@/shared/components/GoogleTagManager/GoogleTagManager";
import Clarity from "@/shared/components/Clarity/Clarity";
import { CheckoutRatesProvider } from "@/providers/CheckoutRatesProvider";
import { getExchangeRates } from "@/shared/lib/exchangeRates.server";
import MetaPixel from "@/shared/components/MetaPixel/MetaPixel";
import MotionProvider from "@/shared/ui/MotionProvider";
import { getOneTimeDonationJarUrl, getSiteSettings, getSocialLinks } from "@/features/site/server/data";
import { OneTimeDonationJarProvider } from "@/providers/OneTimeDonationJarProvider";
import "../globals.css";

export function generateStaticParams() {
  return locales.map((locale) => ({ locale }));
}

export async function generateMetadata({
  params,
}: LocalePageParams<string>): Promise<Metadata> {
  const { locale } = await params;
  if (!hasLocale(locales, locale)) return {};
  return getPageMetadata({ locale });
}

// Variable font: one file per alphabet covers every weight the site uses (300-900),
// instead of twelve static files competing with the first paint.
const raleway = Raleway({
  variable: "--font-raleway",
  subsets: ["latin", "cyrillic"],
});

const unbounded = Unbounded({
  variable: "--font-unbounded",
  subsets: ["latin", "cyrillic"],
});

// Self-hosted instead of a render-blocking Google Fonts @import; only the big numerals use it.
const ranga = Ranga({
  weight: "400",
  variable: "--font-ranga-face",
  subsets: ["latin"],
  preload: false,
});

export default async function LocaleLayout({
  children,
  params,
}: Readonly<LocaleLayoutProps>) {
  const { locale } = await params;
  // Photos come from the Sanity CDN: open the connection before the first <img> asks.
  preconnect("https://cdn.sanity.io");
  if (!hasLocale(locales, locale)) notFound();

  setRequestLocale(locale);
  const messages = await getMessages();
  const [socials, oneTimeDonationJarUrl, rates, siteSettings] = await Promise.all([
    getSocialLinks(),
    getOneTimeDonationJarUrl(),
    getExchangeRates(),
    getSiteSettings(),
  ]);
  const hiddenHrefs = siteSettings.showGiftsCatalog ? [] : ["/gifts"];
  const clientMessages = {
    Header: messages.Header,
    Filters: messages.Filters,
    ContactModal: messages.ContactModal,
    DonateModal: messages.DonateModal,
    DonationForm: messages.DonationForm,
    ThankYouModal: messages.ThankYouModal,
    PaymentReturn: messages.PaymentReturn,
    CheckoutError: messages.CheckoutError,
    Checkout: messages.Checkout,
    Gifts: messages.Gifts,
    KeepingModal: messages.KeepingModal,
  };

  return (
    <html lang={locale} className={`${raleway.variable} ${unbounded.variable} ${ranga.variable}`}>
      <body>
        <MetaPixel />
        <GoogleTagManager />
        <Clarity />
        <JsonLd
          data={getOrganizationSchema(
            locale,
            socials.map((link) => link.href)
          )}
        />
        <NextIntlClientProvider locale={locale} key={locale} messages={clientMessages}>
          <MotionProvider>
            <ModalProvider>
              <OneTimeDonationJarProvider url={oneTimeDonationJarUrl}>
              <CheckoutRatesProvider rates={{ USD: rates.USD, EUR: rates.EUR }}>
                <div className="flex flex-col min-h-screen">
                  <Header socials={socials} hiddenHrefs={hiddenHrefs} />
                  <PaymentReturnClient />
                  <main
                    className={`${raleway.variable} bg-orange-bg flex-1 w-full overflow-x-hidden font-raleway pt-[72px] lg:pt-[80px] 2xl:pt-[88px]`}
                  >
                    {children}
                  </main>
                  <Footer socials={socials} hiddenHrefs={hiddenHrefs} requisites={siteSettings.requisites} />
                </div>
              </CheckoutRatesProvider>
              </OneTimeDonationJarProvider>
            </ModalProvider>
            <div id="modal-root" />
          </MotionProvider>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
