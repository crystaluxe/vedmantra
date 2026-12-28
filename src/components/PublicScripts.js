"use client";
import Script from "next/script";
import { usePathname } from "next/navigation";
import AdChoice from "./AdChoice";
export default function PublicScripts() {
  const path = usePathname();
  if (path.startsWith("/admin") || path.startsWith("/partner")) return <AdChoice/>;
  return (
    <>
      {path!=="/privacy-policy" && <AdChoice/>}
      {/* Google Analytics */}
      <Script
        src="https://www.googletagmanager.com/gtag/js?id=G-EYJL0RXSV6"
        strategy="afterInteractive"
        fetchPriority="low"
      />
      <Script id="google-analytics" strategy="afterInteractive">
        {`
            window.dataLayer = window.dataLayer || [];
            function gtag(){dataLayer.push(arguments);}
            gtag('js', new Date());

            gtag('config', 'G-EYJL0RXSV6', {allow_google_signals:false,allow_ad_personalization_signals:false});
          `}
      </Script>
    </>
  );
}
