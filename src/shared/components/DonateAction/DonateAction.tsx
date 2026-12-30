"use client";
import clsx from "clsx";

import { Link } from "@/i18n/navigation";
import { trackFunnelStep } from "@/shared/lib/analytics";
import { ButtonVariant } from "@/shared/types";
import { cn } from "@/shared/utils";

interface IDonateActionProps {
  buttonText: string;
  color?: string;
  variant?: ButtonVariant;
  className?: string;
}

const variantStyles: Record<ButtonVariant, string> = {
  primary: "text-white bg-green hover:brightness-125",
  secondary: "text-white bg-orange hover:bg-orange/90",
  orange: "text-dark bg-orange-bright hover:bg-orange-bright/90",
  outline: "border border-green text-green hover:bg-green hover:text-white",
};

/** The site-wide "Donate" button: opens the on-site donation page. */
const DonateAction = ({ variant = "secondary", color, buttonText, className }: IDonateActionProps) => (
  <Link
    href="/donate"
    onClick={() => trackFunnelStep("donate_cta_click")}
    className={cn(
      "uppercase rounded-[28px] px-6 leading-[110%] font-bold transition-all duration-300 ease-in-out active:scale-95",
      variantStyles[variant],
      clsx(
        "mx-auto mt-[2px] flex w-full max-w-[300px] items-center justify-center py-3 text-center text-[14px] font-semibold xl:max-w-[383px] xl:text-[18px]",
        color,
        className,
      ),
    )}
  >
    {buttonText}
  </Link>
);

export default DonateAction;
