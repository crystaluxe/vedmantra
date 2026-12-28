import RouteLink from "@/components/RouteLink";
import {FiUser, FiMessageCircle, FiCreditCard, FiHelpCircle, FiArrowLeft} from "react-icons/fi";
import {SunSeal} from "./SolarArt";

const tabs = [
  ["/profile", "My account", FiUser],
  ["/wallet", "Wallet", FiCreditCard],
  ["/chat", "My chats", FiMessageCircle],
];

export default function AccountShell({page, back="/", children}) {
  return <main className="member">
    <div className="member-wrap">
      <RouteLink href={back} className="member-back"><FiArrowLeft/>{back==="/"?"Home":"Return to chat"}</RouteLink>
      <div className="member-layout">
        <nav aria-label="Account">
          {tabs.map(([url,title,Icon])=><RouteLink key={url} href={url} aria-current={url===page?"page":undefined}><Icon/>{title}</RouteLink>)}
          <RouteLink href="/support"><FiHelpCircle/>Help & support</RouteLink>
        </nav>
        <section className="member-body">
          <h1>{tabs.find(([url])=>url===page)[1]}</h1>
          {children}
        </section>
      </div>
    </div>
  </main>
}

export function MemberBanner({children}) {
  return <div className="member-banner"><SunSeal/><div>{children}</div></div>
}
