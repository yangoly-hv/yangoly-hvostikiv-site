import { EmailIcon, PhoneIcon } from "../../../public/images/icons";
import * as motion from "motion/react-client";
import ContactForm from "./ContactForm";
import { getLocale, getTranslations } from "next-intl/server";
import { Locale } from "@/shared/types";
import MetaTrackedLink from "@/shared/components/MetaTrackedLink/MetaTrackedLink";

import SafeImage from "@/shared/components/SafeImage/SafeImage";
const Contacts = async () => {
  const lang = (await getLocale()) as Locale;
  const t = await getTranslations("Contacts");

  return (
    <section id="contacts" className="relative h-[800px] lg:h-[634px] bg-green">
      <div className="site-container relative z-10 top-[60px] lg:top-[113px]">
        <div className="flex flex-col lg:flex-row lg:justify-between lg:items-center">
          <div className="flex flex-col items-center lg:items-start lg:max-w-[340px]">
            <motion.h2
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true }}
              variants={{
                hidden: { opacity: 0, y: 40 },
                visible: {
                  opacity: 1,
                  y: 0,
                  transition: { duration: 0.6, delay: 0.1 },
                },
              }}
              className="section-title mb-3 text-white text-center lg:text-left"
            >
              {t("title")}
            </motion.h2>

            <motion.p
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true }}
              variants={{
                hidden: { opacity: 0, y: 20 },
                visible: {
                  opacity: 1,
                  y: 0,
                  transition: { duration: 0.6, delay: 0.2 },
                },
              }}
              className="mb-10 lg:mb-12 text-[16px] lg:text-[20px] text-white leading-[130%] text-center lg:text-left"
            >
              {t("subtitle")}
            </motion.p>

            <div className="flex flex-col gap-4">
              <motion.div
                initial="hidden"
                whileInView="visible"
                viewport={{ once: true }}
                variants={{
                  hidden: { opacity: 0, y: 10 },
                  visible: {
                    opacity: 1,
                    y: 0,
                    transition: { duration: 0.5, delay: 0.4 },
                  },
                }}
              >
                <MetaTrackedLink
                  href="tel:+380972002400"
                  event="Contact"
                  target="_blank"
                  rel="noopener noreferrer nofollow"
                  className="flex items-center gap-2 text-white leading-[130%] text-[20px] lg:text-[24px] font-semibold"
                >
                  <PhoneIcon className="w-6 h-6" variant="secondary" />
                  38 097 200 24 00
                </MetaTrackedLink>
              </motion.div>

              <motion.div
                initial="hidden"
                whileInView="visible"
                viewport={{ once: true }}
                variants={{
                  hidden: { opacity: 0, y: 10 },
                  visible: {
                    opacity: 1,
                    y: 0,
                    transition: { duration: 0.5, delay: 0.6 },
                  },
                }}
              >
                <MetaTrackedLink
                  href="mailto:angelsuaorg@gmail.com"
                  event="Contact"
                  target="_blank"
                  rel="noopener noreferrer nofollow"
                  className="flex items-center gap-2 text-white leading-[130%] text-[20px] lg:text-[24px] font-semibold"
                >
                  <EmailIcon className="w-6 h-6" variant="secondary" />
                  angelsuaorg@gmail.com
                </MetaTrackedLink>
              </motion.div>
            </div>
          </div>

          <ContactForm lang={lang} />
        </div>
      </div>
      {/* Decoration between the text column and the form: starts 30px after the 340px text column from the
          container's left content edge and scales down on narrower desktops, so it
          never covers the text and only tucks behind the form's edge. */}
      <div
        aria-hidden
        className="pointer-events-none hidden xl:block absolute bottom-0 z-[5] [--dog-w:clamp(400px,calc(50.2vw-286px),678px)] w-(--dog-w) aspect-678/571 left-[calc((100vw-min(100vw,var(--content-max)+2*var(--gutter)))/2+var(--gutter)+370px-0.09*var(--dog-w))]"
      >
        <SafeImage
          src="/images/contacts-union.png"
          alt=""
          width={274}
          height={373}
          sizes="274px"
          className="w-[40.4%] h-auto absolute bottom-0 left-[8.85%] -z-10"
        />
        <SafeImage
          src="/images/contacts-dog.webp"
          alt=""
          width={682}
          height={571}
          sizes="(min-width: 1366px) 682px, 1px"
          className="w-[100.6%] h-auto absolute bottom-0 left-[1.5%]"
        />
      </div>
    </section>
  );
};

export default Contacts;
