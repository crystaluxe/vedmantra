"use client";
import {useState,useEffect} from "react"
import {FiArrowRight,FiPrinter,FiLock} from "react-icons/fi"
import {SunSeal} from "./SolarArt"
import {chart,house,sign,star,place,rashi,match,panchang,calculate,dasha,cities,lat,lon} from "@/lib/jyotish.mjs"
import "./vedic.css"

const pages={kundli:"Free Kundli","kundli-matching":"Kundli matching",calculators:"Calculators",panchang:"Panchang"}
const options={
 "Sun sign":"Compare your Western and Vedic sun signs.",
 "Rashi":"Find the sidereal sign of your birth Moon.",
 "Rising sign":"Calculate the sign rising on the eastern horizon at birth.",
 "Nakshatra":"Find your birth star, quarter and ruling planet.",
 "Vimshottari Dasha":"Major planetary periods using a 365.25-day year, starting with the period active at birth.",
 "Moon phase":"Find the lunar phase and illumination on a chosen date.",
 "Mangal Dosha":"Check Mars in houses 1, 2, 4, 7, 8 and 12. Exceptions are not applied.",
 "Kaal Sarp":"Check the seven traditional planets against the mean lunar nodes.",
 "Sade Sati":"Compare today’s noon Saturn with your birth Moon.",
 "Atmakaraka & Darakaraka":"Highest and lowest degrees within signs, using the seven-planet tradition.",
 Numerology:"Reduce your birth day and full birth date to single digits.",
 "Lo Shu grid":"See the placement of your birth date digits. Dashes show missing numbers.",
 "Name number":"Use the Chaldean letter chart for a name written in English.",
 "Mobile number":"Find the digit sum of a 10-digit phone number, excluding the country code.",
 "Vehicle number":"Find the digit sum of the numeric part of your registration.",
 Age:"Calculate completed years and elapsed days."
}
const initial={date:"",time:"",city:"1",latitude:lat[1],longitude:lon[1],offset:5.5}
function today(offset){return new Date(Date.now()+offset*3600000).toISOString().slice(0,10)}

function Details({person:p,update,title,daily,dateOnly,future}){
 function change(fields){update({...p,...fields})}
 return <fieldset>
  <legend>{title}</legend>
  <label>{future?"Date":"Date of birth"}<input required type="date" min="1900-01-01" max={future?"2100-12-31":today(p.offset)} value={p.date} onChange={e=>change({date:e.target.value})}/></label>
  {!daily&&!dateOnly&&<label>Local time<input required type="time" value={p.time} onChange={e=>change({time:e.target.value})}/></label>}
  {!dateOnly&&<>
    <label className="full">{daily?"Location":"Place"}<select value={p.city} onChange={e=>{
     const city=e.target.value
     change(city==="custom"?{city}:{city,latitude:lat[city],longitude:lon[city],offset:5.5})
    }}>{cities.map((city,i)=><option key={city} value={i}>{city} · India</option>)}<option value="custom">Custom coordinates</option></select></label>
    {p.city==="custom"?<>
     {["latitude","longitude","offset"].map((k,i)=><label key={k}>{["Latitude (°N)","Longitude (°E)","UTC offset (hours)"][i]}<input type="number" required min={[-90,-180,-12][i]} max={[90,180,14][i]} step={i===2?".25":"any"} value={p[k]} onChange={e=>change({[k]:e.target.value})}/></label>)}
     <small className="full">Use negative values for south and west. Include daylight saving for the selected date.</small>
    </>:<small className="full">IST · UTC +05:30. For historical time changes, select custom coordinates.</small>}
  </>}
 </fieldset>
}
function Rows({rows}){
 return <dl>{rows.map(([label,value,detail],i)=><div key={i}><dt>{label}</dt><dd>{value}</dd>{detail&&<small>{detail}</small>}</div>)}</dl>
}
function Horoscope({p,c}){
 const bodies=Object.entries(c.planets)
 return <>
  <div className="birth-map">
   <svg viewBox="0 0 320 320" aria-label="North Indian birth chart, whole sign houses" role="img">
    <path d="M1 1H319V319H1Z M1 1L319 319 M319 1L1 319 M160 1L319 160L160 319L1 160Z" fill="none" stroke="#c59a3a"/>
    {[[160,80],[80,29],[30,80],[80,160],[30,240],[80,291],[160,240],[240,291],[290,240],[240,160],[290,80],[240,29]].map(([x,y],i)=>{
     const list=bodies.filter(([,pos])=>house(pos,c.rising)===i+1).map(([name])=>name.slice(0,2))
     return <g key={i} textAnchor="middle" transform={`translate(${x} ${y-6*Math.ceil(list.length/3)})`}>
       <text fill="#966010" fontSize="11">{(sign(c.rising)+i)%12+1}</text>
       {list.map((_,j)=>j%3===0&&<text key={j} y={14+4*j} fontSize="10">{list.slice(j,j+3).join(" ")}</text>)}
     </g>
    })}
   </svg>
   <div><h3>Birth chart · D1</h3><p>North Indian chart with sign numbers. The top centre is the first house. Read houses anticlockwise.</p><Rows rows={[["Lagna",place(c.rising)],["Moon",place(c.moon)],["Nakshatra",star(c.moon)]]}/></div>
  </div>
  <h3>Planetary positions</h3>
  <Rows rows={bodies.map(([name,x])=>[name,place(x),"House "+house(x,c.rising)+" · "+star(x)])}/>
  <details><summary>Navamsa · D9</summary><Rows rows={[["Lagna",c.rising],...bodies].map(([name,x])=>[name,rashi[sign(x*9%360)],"House "+house(x*9%360,c.rising*9%360)])}/></details>
  <details><summary>Vimshottari Dasha</summary><Rows rows={dasha(p,c.moon)}/></details>
 </>
}
function report(tool,mode,p,q,value){
 if(tool==="panchang"){
  const a=panchang(p)
  return <><h3>At sunrise · {p.date}</h3><p>{p.city==="custom"?p.latitude+"°, "+p.longitude+"°":cities[p.city]} · Local time. +1d means the next day.</p><Rows rows={a.main}/>
   <details><summary>Choghadiya · day and night</summary><Rows rows={a.choghadiya}/></details>
   <details><summary>Planetary hours · Hora</summary><Rows rows={a.horas}/></details></>
 }
 if(tool==="calculators")return <><h3>{mode}</h3><Rows rows={calculate(mode,p,value,today(p.offset))}/></>
 const c=chart(p)
 if(tool==="kundli")return <Horoscope p={p} c={c}/>
 const other=chart(q),m=match(c.moon,other.moon)
 return <><div className="guna"><strong>{m.total} / 36</strong>Ashtakoota score</div>
  <Rows rows={[["Groom",place(c.moon),star(c.moon)],["Bride",place(other.moon),star(other.moon)]]}/>
  <h3>Eight compatibility factors</h3><Rows rows={m.rows}/>
  <p>Traditional North Indian scoring before exceptions. A score cannot predict the success of a relationship.</p></>
}
export default function VedicTools({tool}){
 const daily=tool==="panchang",pair=tool==="kundli-matching",calc=tool==="calculators"
 const [p,setP]=useState(initial),[q,setQ]=useState(initial),[mode,setMode]=useState("Sun sign"),[value,setValue]=useState("")
 const [result,setResult]=useState(null),[error,setError]=useState("")
 const simple=calc&&["Name number","Mobile number","Vehicle number"].includes(mode)
 function clear(){setResult(null);setError("")}
 function run(a){
  clear()
  try{setResult(report(tool,mode,a,q,value))}catch(err){setError(err.message)}
 }
 useEffect(()=>{
  if(daily){
   const current={...initial,date:today(5.5)}
   setP(current)
   try{setResult(report("panchang","",current))}catch(err){setError(err.message)}
  }
 },[daily])
 function shift(n){
  const date=n?new Date(Date.parse(p.date)+n*86400000).toISOString().slice(0,10):today(p.offset)
  const next={...p,date}
  setP(next);run(next)
 }
 return <main className="vedic">
  <div className="vedic-wrap">
   <nav aria-label="Astrology tools">{Object.entries(pages).map(([path,label])=><a key={path} href={"/"+path} aria-current={path===tool?"page":undefined}>{label}</a>)}</nav>
   <div className="vedic-banner"><SunSeal/><small>VEDMANTRA · FREE TOOLS</small><h1>{pages[tool]}</h1>
   <p>{daily?"Local sunrise, the five limbs of the day and auspicious timings.":pair?"Compare two birth charts across the eight traditional Gunas.":calc?"Explore your signs, planetary periods and numerology.":"Your birth chart, planetary positions and major periods."}</p></div>
   <div className="vedic-columns">
    <form onSubmit={e=>{e.preventDefault();run(p)}} onChange={clear} autoComplete="off">
     {calc&&<><label>Choose a calculator<select value={mode} onChange={e=>{setMode(e.target.value);setValue("")}}>{Object.keys(options).map(x=><option key={x}>{x}</option>)}</select></label><p>{options[mode]}</p></>}
     {simple?<label>{mode}<input required maxLength={90} value={value} onChange={e=>setValue(e.target.value)}/></label>:
      <Details person={p} update={setP} daily={daily} future={daily||calc&&mode==="Moon phase"} dateOnly={calc&&["Age","Numerology","Lo Shu grid"].includes(mode)} title={daily?"Day & location":pair?"Groom":"Your details"}/>}
     {pair&&<Details person={q} update={setQ} title="Bride"/>}
     <button className="vm-gold">{daily?"Show Panchang":pair?"Match Kundlis":calc?"Calculate":"Generate Kundli"}<FiArrowRight/></button>
     <small><FiLock/> Calculated on this device. No sign-in needed.</small>
    </form>
    <section aria-live="polite">
     {daily&&<div className="days">{["← Previous","Today","Next →"].map((t,i)=><button key={t} disabled={!p.date||i===0&&p.date<="1900-01-01"||i===2&&p.date>="2100-12-31"} onClick={()=>shift(i-1)}>{t}</button>)}</div>}
     {error?<p role="alert">{error}</p>:result?<>{result}<button className="print" onClick={()=>window.print()}><FiPrinter/> Print or save PDF</button></>:
      <div className="vedic-empty"><SunSeal/><h3>{pair?"Your match report":daily?"Select a day":calc?mode:"Your birth chart"}</h3><p>{pair?"Enter both local birth times to see the score and breakdown.":"Complete the form to see your results here."}</p></div>}
     <small>Vedic positions use approximate Lahiri ayanamsha and mean lunar nodes. Times and sign boundaries can vary by convention. For personal reflection.</small>
    </section>
   </div>
  </div>
 </main>
}
