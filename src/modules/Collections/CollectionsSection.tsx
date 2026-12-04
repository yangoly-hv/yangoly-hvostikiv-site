import { getTranslations } from "next-intl/server";

import { Link } from "@/i18n/navigation";
import { getActiveCollections } from "@/features/collections/server/data";
import { kyivToday } from "@/features/collections/model/kyivDate";
import AnimatedWrapper from "@/shared/components/Animations/AnimationWrapper";
import AnimatedListItem from "@/shared/components/Animations/AnimatedListItem";
import { fadeInAnimation, listVariants } from "@/shared/components/Animations/animationVariants";
import type { AppLocale } from "@/shared/config/site";

import CollectionCard from "./CollectionCard";
import { outlineButtonClassName } from "./buttonStyles";
import type { CollectionLabels } from "./labels";

const HOME_LIMIT = 3;

/** Home page block: active fundraisers stacked one under another. */
export default async function CollectionsSection({ lang }: { lang: AppLocale }) {
  const collections = await getActiveCollections(lang);
  if (!collections.length) return null;

  const t = await getTranslations({ locale: lang });
  const labels = t.raw("Collections") as CollectionLabels;
  const today = kyivToday();
  const visible = collections.slice(0, HOME_LIMIT);

  return (
    <section id="fundraisers" className="relative scroll-mt-[96px] overflow-hidden pb-[56px] pt-[56px] md:pt-[88px] xl:pb-[100px] xl:pt-[120px]">
      <div
        aria-hidden
        className="pointer-events-none absolute left-[-140px] top-[120px] h-[420px] w-[420px] rounded-full bg-[radial-gradient(circle,rgba(255,214,153,0.55),transparent_65%)] blur-2xl"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute bottom-[40px] right-[-120px] h-[420px] w-[420px] rounded-full bg-[radial-gradient(circle,rgba(112,148,128,0.3),transparent_65%)] blur-2xl"
      />
      <div className="container relative mx-auto px-4 xl:px-10">
        <AnimatedWrapper
          as="h2"
          animation={fadeInAnimation({ y: 30 })}
          className="mb-6 text-center font-arial text-[20px] uppercase leading-[130%] xl:mb-12 xl:text-[32px]"
        >
          {labels.title}
        </AnimatedWrapper>

        <AnimatedWrapper
          as="ul"
          animation={listVariants({ staggerChildren: 0.15, delayChildren: 0.1 })}
          className="flex flex-col gap-5 xl:gap-8"
        >
          {visible.map((collection, index) => (
            <AnimatedListItem key={collection.id}>
              <CollectionCard
                collection={collection}
                labels={labels}
                locale={lang}
                today={today}
                variant="compact"
                reverse={index % 2 === 1}
              />
            </AnimatedListItem>
          ))}
        </AnimatedWrapper>

        <AnimatedWrapper
          animation={fadeInAnimation({ y: 20, delay: 0.2 })}
          className="mt-8 flex justify-center xl:mt-12"
        >
          <Link href="/fundraisers" className={`${outlineButtonClassName} w-full gap-2 bg-white sm:w-auto sm:min-w-[320px]`}>
            {labels.allFundraisers}
            <span className="numeric-font inline-flex h-[24px] min-w-[24px] items-center justify-center rounded-full bg-green/10 px-2 text-[13px] normal-case">
              {collections.length}
            </span>
          </Link>
        </AnimatedWrapper>
      </div>
    </section>
  );
}
