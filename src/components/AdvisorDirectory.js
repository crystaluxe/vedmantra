import { FiBriefcase, FiGrid, FiHeart, FiMessageCircle, FiSun, FiTrendingUp, FiStar, FiArrowRight } from "react-icons/fi";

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
    <a target={keepChat?"_blank":undefined} rel="noopener" href={link} className="vm-person">
      <div className="vm-photo" data-online={!!astro.online}>
        {astro.image ? <img src={astro.image} alt="" loading="lazy" referrerPolicy="no-referrer"/> : astro.name?.[0]}
      </div>
      <div>
        <h3>{astro.name}</h3>
        <p>{astro.skills}</p>
        {compact && <small>★ {astro.rating} · ₹{astro.price}/min</small>}
      </div>
    </a>
    {!compact && <div className="vm-rate">
      <span>{astro.rating!=null && <b>★ {astro.rating}</b>} {astro.online?"Online":"Offline"}</span>
      <span><strong>₹{astro.price}</strong>/min</span>
    </div>}
    <a className="vm-chat" target={keepChat?"_blank":undefined} rel="noopener" href={link}>
      {!compact && <FiMessageCircle/>}{astro.online ? compact?"Chat":"Chat now" : "Profile"}
    </a>
  </article>
}

export default function AdvisorDirectory({uniqueAstrologers,selectedCategory="",keepChat=false}){
  const astrologers = filterAstrologersByCategory(uniqueAstrologers, selectedCategory);
  const top = uniqueAstrologers.filter(a=>a.rating!=null).sort((a,b)=>Number(b.rating)-Number(a.rating)).slice(0,5);
  return <>
        <div className="vm-recharge vm-wrap">
          <div><strong>Consultation wallet</strong><p>Add balance for your next chat.</p></div>
          <a className="vm-gold" target={keepChat?"_blank":undefined} rel="noopener" href="/wallet">Recharge <FiArrowRight/></a>
        </div>
        <section className="vm-wrap vm-directory" id="astrologers">
          <div>
            <div className="vm-heading">
              <h2>Meet our astrologers</h2>
              <span>{astrologers.length} profiles</span>
            </div>
            <nav id="explore" aria-label="Filter astrologers">
              {[{key:"",title:"All",Icon:FiGrid}, ...CATEGORIES].map(({key,title,Icon,subtitle})=>
                <a target={keepChat?"_blank":undefined} rel="noopener" key={key} title={subtitle} aria-current={key===selectedCategory?"true":undefined}
                  href={key?`/?category=${key}#astrologers`:"/#astrologers"}><Icon/>{title}</a>)}
            </nav>
            <div className="vm-grid">
              {astrologers.map(a=><Advisor keepChat={keepChat} key={a.id} astro={a}/>)}
            </div>
            {!astrologers.length && <p>No astrologers found. <a className="underline" href="/#astrologers">Clear filters</a></p>}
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
