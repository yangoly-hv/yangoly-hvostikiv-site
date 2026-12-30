import Logo from "@/shared/components/Logo/Logo";
import SocialsList from "@/shared/components/SocialsList/SocialsList";
import { IContacts, INavigationItem } from "@/shared/types";
import { Link } from "@/i18n/navigation";
import { getLocale, getTranslations } from "next-intl/server";
import { CodeSiteTagIcon, EmailIcon, PhoneIcon } from "../../../public/images/icons";
import { LocationIcon } from "../../../public/images/icons/LocationIcon";
import { getSiteSettings, getSocialLinks } from "@/features/site/server/data";
import type { Requisites } from "@/features/site/model/requisites";
import RequisitesList from "@/features/site/ui/RequisitesList";
import type { AppLocale } from "@/shared/config/site";
import type { SocialLink } from "@/shared/lib/socialLinks";
import MetaTrackedLink from "@/shared/components/MetaTrackedLink/MetaTrackedLink";

type FooterProps = {
  socials?: SocialLink[];
  /** Links to leave out, e.g. "/gifts" while the catalog is switched off. */
  hiddenHrefs?: readonly string[];
  requisites?: Requisites;
};

const linkClass = "text-[15px] leading-[140%] text-dark transition-colors hover:text-green";

const Footer = async ({ socials, hiddenHrefs = [], requisites }: FooterProps) => {
  const [t, locale] = await Promise.all([getTranslations("Footer"), getLocale()]);
  const navigation = ((await t.raw("navigation")) as INavigationItem[]).filter((item) => !hiddenHrefs.includes(item.href));
  const contacts = (await t.raw("contacts")) as IContacts;
  const socialLinks = socials ?? (await getSocialLinks());
  const fundRequisites = requisites ?? (await getSiteSettings()).requisites;

  return (
    <footer className="bg-orange-bg pb-8 pt-[calc(var(--section-y)/2)]" data-testid="site-footer">
      <div className="site-container">
        <div className="grid gap-[var(--stack-lg)] border-t border-dark/10 pt-[var(--stack-lg)] md:grid-cols-2 lg:grid-cols-12 lg:gap-8">
          <div className="flex flex-col gap-[var(--stack-md)] lg:col-span-4">
            <Logo href={"/"} className="h-[48px] w-[109px]" variant="color" alt={t("logoAlt")} />
            <div className="flex flex-col gap-3">
              <MetaTrackedLink href="tel:+380972002400" event="Contact" className="flex items-center gap-2 text-[14px] font-medium text-dark">
                <PhoneIcon /> {contacts.phone}
              </MetaTrackedLink>
              <MetaTrackedLink href={`mailto:${contacts.email}`} event="Contact" className="flex items-center gap-2 text-[14px] font-medium text-dark">
                <EmailIcon /> {contacts.email}
              </MetaTrackedLink>
              <p className="flex items-start gap-2 text-[14px] font-medium text-dark">
                <span className="shrink-0"><LocationIcon /></span> {contacts.address}
              </p>
            </div>
            <SocialsList links={socialLinks} iconClass="text-dark" align="start" />
          </div>

          <nav aria-label={t("logoAlt")} className="lg:col-span-4">
            <ul className="grid grid-cols-2 gap-x-6 gap-y-3">
              {navigation.map((item) => (
                <li key={item.href}>
                  <Link className={linkClass} href={item.href}>
                    {item.name}
                  </Link>
                </li>
              ))}
              <li>
                <Link className={`${linkClass} font-semibold text-green`} href="/donate">
                  {t("donate")}
                </Link>
              </li>
              <li>
                <Link className={linkClass} href="/public-offer">
                  {t("offer")}
                </Link>
              </li>
            </ul>
          </nav>

          <div className="flex flex-col gap-3 md:col-span-2 lg:col-span-4">
            <p className="font-arial text-[14px] uppercase text-dark">{t("requisitesTitle")}</p>
            <RequisitesList requisites={fundRequisites} locale={locale as AppLocale} variant="compact" />
            <Link href="/donate#requisites" className="self-start text-[14px] font-semibold text-green underline decoration-green/40 underline-offset-4 hover:decoration-green">
              {t("allRequisites")}
            </Link>
          </div>
        </div>

        <div className="mt-[var(--stack-lg)] flex flex-col items-center gap-1 border-t border-dark/10 pt-6 sm:flex-row sm:justify-end sm:gap-3">
          <p className="text-[8px] font-medium uppercase leading-[120%] text-dark/60">{t("createdBy")}</p>
          <a
            href="https://www.code-site.art"
            target="_blank"
            rel="noopener noreferrer nofollow"
            className="flex items-center gap-2 whitespace-nowrap font-arial text-[13px] leading-[120%] text-dark transition-colors duration-300 hover:text-green"
          >
            CODE-SITE.ART <CodeSiteTagIcon className="mb-1" width={18} height={17} />
          </a>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
