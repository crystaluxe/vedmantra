import "./globals.css";
import "./solar.css";
import "./member.css";
import PublicScripts from "@/components/PublicScripts";
import { Poppins, Raleway } from "next/font/google";
import CustomerSession from "@/components/CustomerSession";
import PWAInstall from "@/components/PWAInstall";
import SiteNavigation from "@/components/SiteNavigation";
import DialogProvider from "@/components/DialogProvider";

const poppins = Poppins({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-body",
  display: "swap",
});

const raleway = Raleway({
  subsets: ["latin"],
  variable: "--font-heading",
  display: "swap",
});

export const metadata = {
  title: "Vedmantra",
  description: "Chat with Top Rated Astrologers",
  manifest: "/manifest.json",

  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "Vedmantra",
  },

  icons: {
    icon: "/icon-192.png",
    apple: "/apple-touch-icon.png",
  },
};


export default function RootLayout({ children }) {
  return (
    <html lang="en" className={`${poppins.variable} ${raleway.variable}`}>
      <head><link rel="preconnect" href="https://cdn.shopify.com" /></head>
      <body
        style={{
          background: "#fffdf4",
          
        }}
      >

        <DialogProvider>
        <PWAInstall />
        <SiteNavigation />
        <CustomerSession>{children}</CustomerSession>
        </DialogProvider>

        <PublicScripts/>
      </body>
    </html>
  );
}
