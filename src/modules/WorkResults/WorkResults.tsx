import * as motion from "motion/react-client";
import AchievementItem from "@/shared/components/AchievementItem/AchievementItem";
import { IWorkResult } from "@/shared/types";
import { getTranslations } from "next-intl/server";
import { getPerformance } from "@/features/home/server/data";


const  WorkResults = async () => {
  const t = await getTranslations("");
  const translation = (await t.raw("WorkResults")) as IWorkResult[];
  const performance = await getPerformance();

  if (!performance) return null;

  const amounts = [
    performance.tailsCount,
    performance.feedCount,
    performance.vaccinesCount,
    performance.treatmentsCount,
  ];
  const results = translation.map((item, index) => ({
    ...item,
    amount: `${amounts[index] ?? 0}+`,
  }));

  return (
    <section className="relative z-10 bg-green py-[40px] md:py-[48px]">
      <div className="site-container flex items-center justify-center">
      <motion.ul
        initial="hidden"
        whileInView="visible"
        viewport={{ once: true, amount: 0.2 }}
        className="grid w-full max-w-[420px] grid-cols-2 gap-x-4 gap-y-6 md:flex md:max-w-none md:items-center md:justify-between md:gap-4 xl:gap-[48px]"
      >
        {results.map((item, index) => (
          <motion.li
            key={index}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true }}
            className="md:min-w-0 md:flex-1"
            variants={{
              hidden: { opacity: 0, y: 20 },
              visible: {
                opacity: 1,
                y: 0,
                transition: {
                  duration: 0.6,
                  ease: "easeOut",
                  delay: 0.2 + index * 0.2,
                },
              },
            }}
          >
            <AchievementItem amount={item.amount} name={item.name} />
          </motion.li>
        ))}
      </motion.ul>
      </div>
    </section>
  );
};

export default WorkResults;
