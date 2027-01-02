import { getTranslations } from "next-intl/server";
import * as motion from "motion/react-client";
import PartnershipHeroMob from "./PartnershipHeroMob";
import PartnershipHeroDesk from "./PartnershipHeroDesk";

const PartnershipHero = async () => {
  const t = await getTranslations("Partnership");

  return (
    <section className="pb-[100px] lg:pb-[145px]">
      <div className="site-container">
        <motion.h1
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: "easeOut" }}
          viewport={{ once: true, amount: 0.2 }}
          className="page-title text-center mt-[60px] mb-[48px]"
        >
          {t("title")}
        </motion.h1>
      </div>
      <PartnershipHeroMob />
      <PartnershipHeroDesk />
    </section>
  );
};

export default PartnershipHero;
