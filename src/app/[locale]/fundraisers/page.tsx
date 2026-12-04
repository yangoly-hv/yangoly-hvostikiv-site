import type { Metadata } from "next";
import type { PortableTextBlock } from "@portabletext/types";
import { getTranslations, setRequestLocale } from "next-intl/server";

import { Link } from "@/i18n/navigation";
import Contacts from "@/modules/Contacts/Contacts";
import CollectionCard from "@/modules/Collections/CollectionCard";
import { primaryButtonClassName } from "@/modules/Collections/buttonStyles";
import type { CollectionLabels } from "@/modules/Collections/labels";
import { getActiveCollections } from "@/features/collections/server/data";
import { kyivToday } from "@/features/collections/model/kyivDate";
import JsonLd from "@/shared/components/JsonLd";
import PortableTextRenderer from "@/shared/components/PortableTextRenderer/PortableTextRenderer";
import { getPageMetadata } from "@/shared/lib/metadata";
import { getItemListSchema } from "@/shared/lib/structuredData";
import type { PageParams } from "@/shared/types";

export async function generateMetadata({ params }: PageParams): Promise<Metadata> {
  const { locale } = await params;
  return getPageMetadata({ locale, key: "fundraisers", path: "/fundraisers" });
}

export default async function FundraisersPage({ params }: PageParams) {
  const { locale } = await params;
  setRequestLocale(locale);

  const [collections, t] = await Promise.all([
    getActiveCollections(locale),
    getTranslations({ locale }),
  ]);
  const labels = t.raw("Collections") as CollectionLabels;
  const today = kyivToday();

  return (
    <>
      <JsonLd
        data={getItemListSchema({
          locale,
          path: "/fundraisers",
          name: labels.title,
          items: collections.map((collection) => ({
            name: collection.title,
            path: `/fundraisers#${collection.anchor}`,
            image: collection.imageUrl ?? undefined,
          })),
        })}
      />
      <section className="relative overflow-hidden pb-[80px] pt-[40px] xl:pb-[120px] xl:pt-[72px]">
        <div
          aria-hidden
          className="pointer-events-none absolute right-[-140px] top-[-60px] h-[420px] w-[420px] rounded-full bg-[radial-gradient(circle,rgba(255,214,153,0.6),transparent_65%)] blur-2xl"
        />
        <div className="container relative mx-auto px-4 xl:px-10">
          <h1 className="mb-6 text-center font-arial text-[24px] uppercase leading-[125%] xl:mb-12 xl:text-[40px]">
            {labels.title}
          </h1>

          {collections.length ? (
            <ul className="flex flex-col gap-5 xl:gap-10">
              {collections.map((collection, index) => (
                <li key={collection.id}>
                  <CollectionCard
                    collection={collection}
                    labels={labels}
                    locale={locale}
                    today={today}
                    variant="full"
                    reverse={index % 2 === 1}
                    priority={index === 0}
                    description={
                      collection.description.length ? (
                        <PortableTextRenderer
                          value={collection.description as PortableTextBlock[]}
                        />
                      ) : null
                    }
                  />
                </li>
              ))}
            </ul>
          ) : (
            <div className="mx-auto flex max-w-[560px] flex-col items-center gap-6 rounded-[14px] bg-white px-6 py-12 text-center shadow-blogCard">
              <p className="text-[15px] leading-[150%] text-dark/75 xl:text-[18px]">{labels.empty}</p>
              <Link href="/" className={primaryButtonClassName}>
                {labels.toHome}
              </Link>
            </div>
          )}
        </div>
      </section>
      <Contacts />
    </>
  );
}
