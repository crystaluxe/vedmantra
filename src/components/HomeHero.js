import { FiArrowRight, FiCalendar } from "react-icons/fi";
import SolarArt from "./SolarArt";

export default function HomeHero({astrologers}) {
  const online = astrologers.filter(a=>a.online);
  const faces = astrologers.filter(a=>a.image).sort((a,b)=>Number(b.online)-Number(a.online)).slice(0,3);
  const price = astrologers.length ? Math.min(...astrologers.map(a=>a.price)) : null;
  return <section className="vm-hero">
    <SolarArt/>
    <div className="orbit-light" aria-hidden="true"><i/><i/><i/></div>
    <div className="vm-wrap">
      <div className="vm-copy">
        <div className="vm-kicker"><span>✦</span> Personal Vedic astrology <span>✦</span></div>
        <h1>Your questions.<br/><em>Cosmic clarity.</em></h1>
        <p>Chat one-on-one with an astrologer about love, career, money and the choices ahead.</p>
        <div className="vm-actions">
          <a href="#astrologers" className="vm-gold">Find an astrologer <FiArrowRight/></a>
          <a href="#daily-horoscope"><FiCalendar/> Daily horoscope</a>
        </div>
        <div className="vm-stats">
          <div>{faces.map(a=><a key={a.id} href={`/astrologer/${a.id}`}><img src={a.image} alt={a.name} referrerPolicy="no-referrer"/></a>)}</div>
          <span><b>{online.length}</b> online</span>
          {price!=null && <span>From <b>₹{price}/min</b></span>}
        </div>
      </div>
    </div>
  </section>
}
