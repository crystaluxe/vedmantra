import RouteLink from "@/components/RouteLink";
import {FiHeart,FiCalendar,FiCompass,FiGrid,FiSun,FiStar,FiMessageCircle,FiShoppingBag,FiArrowUpRight,FiPlus} from "react-icons/fi";
import PushNotificationRegister from "@/components/PushNotificationRegister";
import { publicDirectory } from "@/lib/consultants";
import ZodiacExplorer from "@/components/ZodiacExplorer";
import {LiveHero,LiveAdvisors} from "@/components/LiveAdvisors";
import DailyHoroscope from "@/components/DailyHoroscope";
import AdvisorDirectory from "@/components/AdvisorDirectory";

export default async function HomePage({ searchParams }) {
  const params = await searchParams;
  const selectedCategory = params?.category || "";
  const uniqueAstrologers = await publicDirectory();
  return (
    <>
      <PushNotificationRegister />
      <main className="vm-home">
        <LiveAdvisors initial={uniqueAstrologers}>
        <LiveHero/>
        <nav className="vm-services vm-wrap" aria-label="Explore Vedmantra">
          {[[FiMessageCircle,"Live chat","#astrologers","Meet our astrologers"],[FiSun,"Daily horoscope","#daily-horoscope","Read your forecast"],[FiStar,"Zodiac signs","#zodiac","Explore all 12 signs"],[FiShoppingBag,"Crystaluxe","https://crystaluxe.in","Shop crystals & jewellery"]].map(([Icon,label,url,detail])=>
            <RouteLink key={url} href={url}><Icon/><div>{label}<small>{detail}</small></div><FiArrowUpRight/></RouteLink>)}
        </nav>
        <nav className="vm-free vm-wrap" aria-label="Free astrology tools">
          {[[FiCompass,"Free Kundli","kundli"],[FiHeart,"Kundli matching","kundli-matching"],[FiGrid,"Calculators","calculators"],[FiCalendar,"Panchang","panchang"]].map(([Icon,label,path])=>
            <RouteLink key={path} href={"/"+path}><Icon/>{label}</RouteLink>)}
        </nav>
        <AdvisorDirectory key={selectedCategory} selectedCategory={selectedCategory}/>
        </LiveAdvisors>
        <DailyHoroscope/>
        <section className="mx-auto max-w-7xl px-5 py-16 lg:px-8"><div className="text-center"><p className="text-xs font-bold uppercase tracking-[.24em] text-[#935601]">Simple & Personal</p><h2 className="mt-3 font-display text-3xl font-semibold text-[#281e0d] md:text-4xl">Your guidance, in three steps</h2></div><div className="mt-10 grid gap-5 md:grid-cols-3">{[["01","Find your astrologer","Explore profiles and select a consultant."],["02","Prepare your wallet","Add balance securely before your consultation."],["03","Start your conversation","Chat online and explore your questions."]].map(([n,t,d])=><div key={n} className="rounded-3xl border border-[#E9D9C4] bg-[#FFF9F0] p-8"><span className="font-display text-4xl text-[#C6A15B]">{n}</span><h3 className="mt-5 text-lg font-bold text-[#281e0d]">{t}</h3><p className="mt-3 text-sm leading-6 text-[#786B64]">{d}</p></div>)}</div></section>

        <ZodiacExplorer />

        <section className="mx-auto max-w-7xl px-5 py-16 lg:px-8"><div className="flex flex-col items-center justify-between gap-6 rounded-[32px] border border-[#E9D9C4] bg-[#FFF9F0] p-8 md:flex-row md:p-12"><div><p className="text-xs font-bold uppercase tracking-[.24em] text-[#935601]">Crystaluxe Mall</p><h2 className="mt-3 font-display text-3xl font-semibold text-[#281e0d]">Bring intention into everyday life.</h2><p className="mt-3 max-w-xl text-sm leading-7 text-[#786B64]">Explore crystals, bracelets and thoughtfully selected spiritual products.</p></div><RouteLink href="https://crystaluxe.in" target="_blank" rel="noopener noreferrer" className="shrink-0 rounded-full bg-[#ffdb32] text-[#251b09]! px-7 py-4 text-sm font-bold text-white">Explore Crystaluxe →</RouteLink></div></section>
        <section className="vm-faq vm-wrap" id="questions">
          <div><div className="vm-kicker">✦ Vedmantra support</div><h2>Common questions</h2><RouteLink href="/support">Get in touch ↗</RouteLink></div>
          <div>{[
            ["How do I choose an astrologer?","Search by name or expertise, filter by availability and open a profile to see the consultation rate before starting a chat."],
            ["How much does a chat cost?","Each astrologer sets a per-minute rate shown on their profile. Eligible new users get the first five minutes free."],
            ["Where can I check a recharge?","Open Wallet to see your balance and transactions. If a payment is missing, select Check recent payments."],
            ["Do I need to pay for my daily horoscope?","No. Select your sun sign under Daily horoscope to read your free forecast."]
          ].map(([q,a])=><details key={q}><summary>{q}<FiPlus/></summary><p>{a}</p></details>)}</div>
        </section>
        <footer className="border-t border-[#D9C8AE] bg-[#FFF9F0] px-5 py-9"><div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-4 text-sm"><span className="font-display text-2xl font-semibold text-[#482f07]">✺ Vedmantra</span><div className="flex flex-wrap gap-5 font-semibold text-[#482f07]"><RouteLink href="/">Home</RouteLink><RouteLink href="/wallet">Wallet</RouteLink><RouteLink href="/chat">Chats</RouteLink><RouteLink href="/profile">Profile</RouteLink><RouteLink href="/support">Support</RouteLink><RouteLink href="/privacy-policy#ad-settings">Ad settings</RouteLink></div><div className="text-xs text-[#786B64]"><p>Vedic wisdom for modern lives.</p><RouteLink href="https://freehoroscopeapi.com" target="_blank" rel="noopener noreferrer" className="mt-2 inline-block text-[10px] underline underline-offset-4">Powered by FreeHoroscopeAPI</RouteLink></div></div></footer>
      </main>
    </>
  );
}
