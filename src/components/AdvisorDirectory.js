"use client";
import {portrait} from "@/lib/portrait.mjs";
import RouteLink from "@/components/RouteLink";
import {useAdvisors} from "./LiveAdvisors";
import {byAvailability} from "@/lib/advisor-order";
import {useState} from "react";
import { FiSearch, FiBriefcase, FiGrid, FiHeart, FiMessageCircle, FiSun, FiTrendingUp, FiStar, FiArrowRight } from "react-icons/fi";

const CATEGORIES = [
  {
    key: "money",
    title: "Money",
    subtitle: "Finance, wealth & debt",
    Icon: FiTrendingUp,
  },
  {
    key: "career",
    title: "Career",
    subtitle: "Job, business & growth",
    Icon: FiBriefcase,
  },
  {
    key: "love",
    title: "Love",
    subtitle: "Relationship & marriage",
    Icon: FiHeart,
  },
  {
    key: "women",
    title: "Women Only",
    subtitle: "Family, pregnancy & emotions",
    Icon: FiSun,
  },
];

function filterAstrologersByCategory(astrologers, category) {
  if (!category) return astrologers;

  const categoryMap = {
    money: ["money", "finance", "business", "wealth", "career", "financial"],
    career: ["career", "job", "business", "education", "exam", "growth"],
    love: ["love", "relationship", "marriage", "family", "compatibility"],
    women: ["women", "pregnancy", "family", "relationship", "emotional", "love"],
  };

  const keywords = categoryMap[category] || [];

  return astrologers.filter((astro) => {
    const text = `${astro.name || ""} ${astro.skills || ""}`.toLowerCase();
    return keywords.some((keyword) => text.includes(keyword));
  });
}



function Advisor({astro,compact=false,keepChat}) {
  const link = `/astrologer/${astro.id}`;
  return <article className={compact?"vm-row":"vm-card"}>
    <RouteLink target={keepChat?"_blank":undefined} rel="noopener" href={link} className="vm-person">
      <div className="vm-photo" data-online={!!astro.online}>
        {astro.image ? <img src={portrait(astro.image)} decoding="async" alt="" loading="lazy" referrerPolicy="no-referrer"/> : astro.name?.[0]}
      </div>
      <div>
        <h3>{astro.name}</h3>
        <p>{astro.skills}</p>
        {compact && <small>★ {astro.rating} · ₹{astro.price}/min</small>}
      </div>
    </RouteLink>
    {!compact && <div className="vm-rate">
      <span>{astro.rating!=null && <b>★ {astro.rating}</b>} {astro.online?"Online":"Offline"}</span>
      <span><strong>₹{astro.price}</strong>/min</span>
    </div>}
    <RouteLink className="vm-chat" target={keepChat?"_blank":undefined} rel="noopener" href={link}>
      {!compact && <FiMessageCircle/>}{astro.online ? compact?"Chat":"Chat now" : "Profile"}
    </RouteLink>
  </article>
}

export default function AdvisorDirectory({uniqueAstrologers:initial,selectedCategory="",keepChat=false}){
  const uniqueAstrologers = useAdvisors() ?? initial;
  const [search,setSearch]=useState("");
  const [order,setOrder]=useState("");
  const [available,setAvailable]=useState(false);
  const [limit,setLimit]=useState(9);
  const query=search.trim().toLowerCase();
  const matches = filterAstrologersByCategory(uniqueAstrologers, selectedCategory)
    .filter(a=>(!available || a.online) && [a.name,a.skills].some(field=>String(field||"").toLowerCase().includes(query)));
  const astrologers = byAvailability(matches,order);
  function clear(){setSearch("");setOrder("");setAvailable(false);setLimit(9)}
  const top = byAvailability(uniqueAstrologers.filter(a=>a.rating!=null),"rating").slice(0,5);
  return <>
        <div className="vm-recharge vm-wrap">
          <div><strong>Consultation wallet</strong><p>Add balance for your next chat.</p></div>
          <RouteLink className="vm-gold" target={keepChat?"_blank":undefined} rel="noopener" href="/wallet">Recharge <FiArrowRight/></RouteLink>
        </div>
        <section className="vm-wrap vm-directory" id="astrologers">
          <div>
            <div className="vm-heading">
              <h2>Meet our astrologers</h2>
              <span aria-live="polite">{astrologers.length} profiles</span>
            </div>
            <nav id="explore" aria-label="Filter astrologers">
              {[{key:"",title:"All",Icon:FiGrid}, ...CATEGORIES].map(({key,title,Icon,subtitle})=>
                <RouteLink target={keepChat?"_blank":undefined} rel="noopener" key={key} title={subtitle} aria-current={key===selectedCategory?"true":undefined}
                  href={key?`/?category=${key}#astrologers`:"/#astrologers"}><Icon/>{title}</RouteLink>)}
            </nav>
            <div className="vm-search">
              <label><FiSearch/><input type="search" aria-label="Search advisors" placeholder="Search by name or expertise" value={search} onChange={e=>{setSearch(e.target.value);setLimit(9)}}/></label>
              <button aria-pressed={available} onClick={()=>{setAvailable(!available);setLimit(9)}}><i/> Online now</button>
              <select aria-label="Sort astrologers" value={order} onChange={e=>{setOrder(e.target.value);setLimit(9)}}>
                <option value="">Online first</option><option value="rating">Highest rated</option><option value="price">Lowest price</option>
              </select>
            </div>
            <div className="vm-grid">
              {astrologers.slice(0,limit).map(a=><Advisor keepChat={keepChat} key={a.id} astro={a}/>)}
            </div>
            {astrologers.length>limit && <button className="vm-more" onClick={()=>setLimit(limit+9)}>Show more astrologers ↓</button>}
            {!astrologers.length && <p>No matching astrologers. {available||query ? <button className="underline" onClick={clear}>Reset search</button> : <RouteLink target={keepChat?"_blank":undefined} rel="noopener" className="underline" href="/#astrologers">Clear filters</RouteLink>}</p>}
          </div>
          <aside>
            <div className="vm-offer"><FiStar/> <div><strong>First 5 minutes free</strong><p>For eligible new users</p></div></div>
            {top.length>0 && <section><div className="vm-kicker">✦ Advisor spotlight</div>
            <h2>Top rated</h2>
            {top.map(a=><Advisor keepChat={keepChat} key={a.id} astro={a} compact/>)}</section>}
          </aside>
        </section>
  </>
}
