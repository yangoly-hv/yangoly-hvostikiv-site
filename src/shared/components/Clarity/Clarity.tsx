import Script from "next/script";

import { getClarityId } from "@/shared/lib/clarityId";

/**
 * Microsoft Clarity session recordings and heatmaps. Text inputs are masked by
 * Clarity's default; donor fields also carry data-clarity-mask.
 */
export default function Clarity() {
  const clarityId = getClarityId();
  if (!clarityId) return null;

  return (
    <Script id="microsoft-clarity" strategy="afterInteractive">
      {`(function(c,l,a,r,i,t,y){c[a]=c[a]||function(){(c[a].q=c[a].q||[]).push(arguments)};
t=l.createElement(r);t.async=1;t.src="https://www.clarity.ms/tag/"+i;
y=l.getElementsByTagName(r)[0];y.parentNode.insertBefore(t,y);
})(window,document,"clarity","script","${clarityId}");`}
    </Script>
  );
}
