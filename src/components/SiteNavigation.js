"use client";

import { usePathname } from "next/navigation";
import { FiUser,FiMessageCircle,FiArrowUpRight,FiArrowRight,FiHome,FiCompass,FiCreditCard } from "react-icons/fi";
import HomeWalletBalance from "./HomeWalletBalance";
import { SunSeal } from "./SolarArt";

const items = [
  ["/","Home",FiHome],["/#astrologers","Advisors",FiCompass],["/chat","Chats",FiMessageCircle],
  ["/wallet","Wallet",FiCreditCard],["/profile","Profile",FiUser]
];

export default function SiteNavigation(){
  const path=usePathname();
  if(path.startsWith("/partner") || path.startsWith("/admin") || ["/test","/crystaluxe"].includes(path)) return null;
  const room=path.startsWith("/chat/");
  return <>
    <header className={`vm-nav ${room?"room-nav":""}`}>
      <div className="vm-wrap">
        <a target={room?"_blank":undefined} rel="noopener" href="/" className="vm-brand"><SunSeal/>Vedmantra</a>
        <nav aria-label="Main">
          <a target={room?"_blank":undefined} rel="noopener" href="/#astrologers">Consultations</a>
          <a target={room?"_blank":undefined} rel="noopener" href="/#daily-horoscope">Horoscope</a>
          <a target={room?"_blank":undefined} rel="noopener" href="/calculators">Free tools</a>
          <a target={room?"_blank":undefined} rel="noopener" href="/panchang">Panchang</a>
          <a href="https://crystaluxe.in" target="_blank" rel="noopener noreferrer">Shop <FiArrowUpRight/></a>
        </nav>
        <div className="vm-tools">
          {path==="/" ? <HomeWalletBalance/> : <a target={room?"_blank":undefined} rel="noopener" href="/wallet"><FiCreditCard/> Wallet</a>}
          <a target={room?"_blank":undefined} rel="noopener" href="/chat" aria-label="My chats"><FiMessageCircle/></a>
          <a target={room?"_blank":undefined} rel="noopener" href="/profile" aria-current={path==="/profile"?"page":undefined} aria-label="Profile"><FiUser/></a>
          <a target={room?"_blank":undefined} rel="noopener" href="/#astrologers" className="vm-gold">Talk now <FiArrowRight/></a>
        </div>
      </div>
    </header>
    {!room && path!=="/login" && <nav aria-label="Mobile navigation" className="vm-mobile">
      {items.map(([href,label,Icon])=><a key={href} href={href} aria-current={path===href?"page":undefined}><Icon/>{label}</a>)}
    </nav>}
  </>
}
