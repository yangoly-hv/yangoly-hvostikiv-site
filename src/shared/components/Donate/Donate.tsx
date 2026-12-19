"use client";
import { IDonateProps } from "@/shared/types";
import { fadeInAnimation } from "@/shared/components/Animations/animationVariants";
import AnimatedWrapper from "@/shared/components/Animations/AnimationWrapper";
import { Link } from "@/i18n/navigation";
import { trackFunnelStep } from "@/shared/lib/analytics";
import { cn } from "@/shared/utils";

export default function Donate({ buttonText, className = "" }: IDonateProps) {
  return (
    <AnimatedWrapper animation={fadeInAnimation({ y: 30, delay: 0.4 })}>
      <Link
        href="/donate"
        onClick={() => trackFunnelStep("donate_cta_click")}
        className={cn(
          "inline-flex items-center justify-center rounded-[28px] bg-green px-6 py-3 text-center text-[14px] font-bold uppercase leading-[110%] text-white transition-all duration-300 ease-in-out hover:brightness-125 active:scale-95 xl:text-[18px]",
          className,
        )}
      >
        {buttonText}
      </Link>
    </AnimatedWrapper>
  );
}
