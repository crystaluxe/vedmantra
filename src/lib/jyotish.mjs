// Vedmantra conventions shared with Android Sky and Guna.
import {Observer,SearchRiseSet,SunPosition,EclipticGeoMoon,GeoVector,Ecliptic,SiderealTime} from 'astronomy-engine'
export const signs="Aries Taurus Gemini Cancer Leo Virgo Libra Scorpio Sagittarius Capricorn Aquarius Pisces".split(" ")
export const rashi="Mesh Vrishabh Mithun Kark Singh Kanya Tula Vrishchik Dhanu Makar Kumbh Meen".split(" ")
export const stars = "Ashwini|Bharani|Krittika|Rohini|Mrigashira|Ardra|Punarvasu|Pushya|Ashlesha|Magha|Purva Phalguni|Uttara Phalguni|Hasta|Chitra|Swati|Vishakha|Anuradha|Jyeshtha|Mula|Purva Ashadha|Uttara Ashadha|Shravana|Dhanishtha|Shatabhisha|Purva Bhadrapada|Uttara Bhadrapada|Revati".split("|")
export const yoga = "Vishkambha Priti Ayushman Saubhagya Shobhana Atiganda Sukarma Dhriti Shula Ganda Vriddhi Dhruva Vyaghata Harshana Vajra Siddhi Vyatipata Variyana Parigha Shiva Siddha Sadhya Shubha Shukla Brahma Indra Vaidhriti".split(" ")
export const tithi = "Pratipada Dwitiya Tritiya Chaturthi Panchami Shashthi Saptami Ashtami Navami Dashami Ekadashi Dwadashi Trayodashi Chaturdashi Purnima".split(" ")
export const karan = "Bava Balava Kaulava Taitila Gara Vanija Vishti Shakuni Chatushpada Naga Kimstughna".split(" ")
export const cities = "Ujjain Delhi Mumbai Bengaluru Kolkata Chennai Hyderabad Pune Ahmedabad Jaipur Lucknow Chandigarh Bhopal Indore Patna Varanasi Surat Kochi Guwahati Nagpur".split(" ")
export const lat = [23.18,28.61,19.08,12.97,22.57,13.08,17.39,18.52,23.02,26.91,26.85,30.73,23.26,22.72,25.59,25.32,21.17,9.93,26.14,21.15]
export const lon = [75.79,77.21,72.88,77.59,88.36,80.27,78.49,73.86,72.57,75.79,80.95,76.78,77.41,75.86,85.14,82.97,72.83,76.27,91.74,79.09]
export const names = ["Varna","Vashya","Tara","Yoni","Graha Maitri","Gana","Bhakoot","Nadi"]
export const animals = "Horse Buffalo Lion Elephant Sheep Monkey Mongoose Serpent Deer Dog Cat Rat Tiger Cow".split(" ")
export const affinity = ["40123221323313","04133222322213","11401222112121","23042222223212","33124031323213","22220421222212","22223240212222","12221104111121","33123221402212","22122211041111","32233221214022","32122221210422","11211122112240","33123221212204"]
export const animal = [0,3,4,7,7,9,10,4,10,11,11,13,1,12,1,12,8,8,9,5,6,5,2,0,2,13,3]
export const temperament = [0,1,2,1,0,1,0,0,2,2,1,1,0,2,0,2,0,2,2,1,1,0,2,2,1,1,0]
export const rulers = "Sun Moon Mars Mercury Jupiter Venus Saturn".split(" ")
export const lord = [2,5,3,1,0,3,5,2,4,6,6,4]
export const friends = ["124","03","014","05","012","36","35"]
export const enemies = ["56","","3","1","35","01","012"]
export const vashya = [[2,1,1,0,1],[1,2,.5,0,1],[1,.5,2,0,1],[0,0,0,2,0],[1,1,1,0,2]]
export const gana = [[6,6,1],[5,6,0],[0,0,6]]
export const explanation = [
        "The traditional order compares the two Moon sign categories. It describes no person’s worth.",
        "Compares sign groups. The exact Moon degree matters halfway through Dhanu and Makar.",
        "Count birth stars inclusively in both directions. Each cycle position outside 3, 5 and 7 adds 1.5.",
        "The two birth stars map to animals. The affinity table ranges from opposing pairs to the same animal.",
        "Uses natural friendship between the two Moon sign rulers, assessed in both directions.",
        "Compares the two traditional temperament groups. Reversing the profile order can change this score.",
        "The 2/12, 5/9 and 6/8 Moon sign distances score zero before exceptions.",
        "Different Nadi groups receive eight points. This grouping cannot assess health or fertility."
    ]
const mod=(x,n=360)=>((x%n)+n)%n
const rad=Math.PI/180, day=86400000
export const sign=x=>Math.floor(x/30)
export const mansion=x=>Math.floor(x*27/360)
export const star=x=>stars[mansion(x)]+" · Pada "+(1+Math.floor(x*108/360)%4)
export const place=x=>rashi[sign(x)]+" ("+signs[sign(x)]+") "+(Math.floor(x%30*100)/100).toFixed(2)+"°"
export function instant(p){
 const {date,time,offset,latitude,longitude}=p
 const stamp=Date.parse(date+"T"+time+":00Z")
 if(!Number.isFinite(stamp)||new Date(stamp).toISOString().slice(0,10)!==date||date<"1900-01-01"||date>"2100-12-31"||
 [latitude,longitude,offset].some(x=>x===""||!Number.isFinite(+x))||Math.abs(latitude)>90||Math.abs(longitude)>180||offset< -12||offset>14)
 throw Error("Check the date, time, coordinates and UTC offset.")
 return new Date(stamp-offset*3600000)
}
function sky(d){
 const t=(+d/day-10957.5)/36525
 const node=mod(125.04452-1934.136261*t+.0020708*t*t+t*t*t/450000)
 const nut=(-17.2*Math.sin(node*rad)-1.32*Math.sin(2*(280.4665+36000.7698*t)*rad)-
 .23*Math.sin(2*(218.3165+481267.8813*t)*rad)+.21*Math.sin(2*node*rad))/3600
 const offset=23.857092+(5028.796195*t+1.1054348*t*t)/3600+nut
 const tropical=SunPosition(d).elon
 const sun=mod(tropical-offset),moon=mod(EclipticGeoMoon(d).lon-offset)
 return {sun,moon,tropical,offset,node:mod(node+nut-offset),tilt:(23.439291-.0130042*t+9.2*Math.cos(node*rad)/3600)*rad}
}
export function chart(p){
 const d=instant(p),{sun,moon,tropical,offset,node,tilt}=sky(d)
 const s=(15*SiderealTime(d)+Number(p.longitude))*rad
 const rising=mod(Math.atan2(Math.cos(s),-Math.sin(s)*Math.cos(tilt)-Math.tan(p.latitude*rad)*Math.sin(tilt))/rad-offset)
 const planets={Sun:sun,Moon:moon}
 for(const name of rulers.slice(2)) planets[name]=mod(Ecliptic(GeoVector(name,d,true)).elon-offset)
 return {rising,moon,sun,tropical,planets:{...planets,Rahu:node,Ketu:mod(node+180)}}
}
function profile(x){
 const z=sign(x),n=mansion(x)
 return [[2,1,0,3][z%4],[0,0,1,2,3,1,1,4,x<255?1:0,x<285?0:2,1,2][z],n,animal[n],lord[z],temperament[n],z,[0,1,2,2,1,0][n%6]]
}
export function match(x,y){
 const a=profile(x),b=profile(y)
 const cycle=(l,r)=>mod(r-l,27)%9+1
 const tara=k=>[3,5,7].includes(k)?0:1.5
 const c=cycle(a[2],b[2]),e=cycle(b[2],a[2])
 const relation=(i,j)=>friends[i].includes(j)?2:enemies[i].includes(j)?0:1
 const i=a[4],j=b[4],dist=Math.abs(a[6]-b[6])
 const points=[Number(a[0]>=b[0]),vashya[a[1]][b[1]],tara(c)+tara(e),Number(affinity[a[3]][b[3]]),
 i===j?5:[[0,.5,1],[.5,3,4],[1,4,5]][relation(i,j)][relation(j,i)],gana[a[5]][b[5]],
 [1,4,5].includes(Math.min(dist,12-dist))?0:7,a[7]===b[7]?0:8]
 const groups=[["Shudra","Vaishya","Kshatriya","Brahmin"],["Chatushpada","Manav","Jalchar","Vanchar","Keet"],stars,animals,rulers,["Deva","Manushya","Rakshasa"],rashi,["Adi","Madhya","Antya"]]
 return {total:points.reduce((x,y)=>x+y,0),rows:names.map((name,k)=>[name,points[k]+" / "+(k+1),groups[k][a[k]]+" · "+groups[k][b[k]]+". "+explanation[k]])}
}
export function limbs(d){
 const {sun,moon}=sky(d),angle=mod(moon-sun),t=Math.floor(angle/12),k=Math.floor(angle/6)
 return [(t<15?"Shukla ":"Krishna ")+(t===29?"Amavasya":tithi[t%15]),stars[mansion(moon)],yoga[mansion(mod(sun+moon))],karan[k===0?10:k>=57?k-50:(k-1)%7]]
}
export function panchang(p){
 const start=instant({...p,time:"00:00"}),weekday=new Date(p.date+"T00:00Z").getUTCDay()
 const obs=new Observer(+p.latitude,+p.longitude,0)
 function event(body,dir,from=start){
  const at=SearchRiseSet(body,obs,dir,from,1.01)?.date
  return at && at-from<day?+at:null
 }
 const rise=event("Sun",1),set=event("Sun",-1),next=event("Sun",1,new Date(+start+day))
 if(!rise||!set||rise>=set||!next)throw Error("No regular sunrise and sunset for this location. Check the UTC offset or select a different date.")
 const clock=x=>{
  if(!x)return "No event today"
  const min=Math.round((x-start)/60000)
  return String(Math.floor(min/60)%24).padStart(2,"0")+":"+String(min%60).padStart(2,"0")+(min>=1440?" +"+Math.floor(min/1440)+"d":"")
 }
 const parts=limbs(new Date(rise))
 const main=parts.map((name,i)=>{
  let a=rise,b=rise+2*day
  for(let j=0;j<17;j++){
   const mid=(a+b)/2
   if(limbs(new Date(mid))[i]===name)a=mid
   else b=mid
  }
  return [["Tithi","Nakshatra","Yoga","Karana"][i],name,"Until "+clock(b)]
 })
 const period=(idx,n=8,night=false)=>{
  const a=night?set:rise,step=((night?next:set)-a)/n
  return clock(a+step*idx)+" – "+clock(a+step*(idx+1))
 }
 const chog=["Udveg","Char","Labh","Amrit","Kaal","Shubh","Rog"]
 const hora=["Sun","Venus","Mercury","Moon","Saturn","Jupiter","Mars"]
 return {main:[["Vara",["Sunday","Monday","Tuesday","Wednesday","Thursday","Friday","Saturday"][weekday]],...main,
 ["Moon sign",place(sky(new Date(rise)).moon)],["Sunrise",clock(rise)],["Sunset",clock(set)],["Moonrise",clock(event("Moon",1))],["Moonset",clock(event("Moon",-1))],
 ["Rahu Kaal",period([7,1,6,4,5,3,2][weekday])],["Yamaganda",period([4,3,2,1,0,6,5][weekday])],["Gulika",period([6,5,4,3,2,1,0][weekday])]],
 choghadiya:Array.from({length:16},(_,i)=>[i<8?chog[(weekday*3+i)%7]:chog[mod(5+weekday*3-(i%8)*2,7)],period(i%8,8,i>=8)]),
 horas:Array.from({length:24},(_,i)=>[hora[(weekday*3+i)%7],period(i%12,12,i>=12)])}
}

export const house=(x,origin)=>mod(sign(x)-sign(origin),12)+1
export function dasha(p,moon){
 const periods=[7,20,6,10,7,18,16,19,17]
 const sequence="Ketu Venus Sun Moon Mars Rahu Jupiter Saturn Mercury".split(" ")
 const fraction=moon*27/360,first=Math.floor(fraction)%9
 let cursor=+instant(p)-periods[first]*(fraction%1)*365.25*day
 const date=x=>new Date(x+p.offset*3600000).toISOString().slice(0,10)
 return Array.from({length:10},(_,n)=>{
  const i=(first+n)%9,start=cursor
  cursor+=periods[i]*365.25*day
  return [sequence[i],date(start)+" → "+date(cursor)]
 })
}
export const reduceNumber=x=>x===0?0:1+(x-1)%9
export function numerology(date){
 const digits=date.replaceAll("-","").split("").map(Number)
 return [["Mulank",reduceNumber(Number(date.slice(-2)))],["Life path",reduceNumber(digits.reduce((a,b)=>a+b,0))]]
}
export function calculate(mode,p,value,today){
 if(mode==="Numerology")return numerology(p.date)
 if(mode==="Lo Shu grid")return [[4,9,2],[3,5,7],[8,1,6]].map((row,i)=>["Row "+(i+1),row.map(n=>String(n).repeat(p.date.split(n).length-1)||"–").join("   |   ")])
 if(mode==="Age"){
  const [year,m,d]=today.split("-").map(Number),[y,month,birth]=p.date.split("-").map(Number)
  return [["Completed years",year-y-Number(m<month||m===month&&d<birth)],["Days",Math.round((Date.parse(today)-Date.parse(p.date))/day)]]
 }
 if(mode==="Name number"){
  const letters=value.toUpperCase().replace(/[^A-Z]/g,"")
  if(!letters)throw Error("Enter a name in the Latin alphabet.")
  const total=[...letters].reduce((sum,c)=>sum+["AIJQY","BKR","CGLS","DMT","EHNX","UVW","OZ","FP"].findIndex(s=>s.includes(c))+1,0)
  return [["Chaldean total",total],["Name number",reduceNumber(total)]]
 }
 if(["Mobile number","Vehicle number"].includes(mode)){
  const digits=value.replace(/\D/g,"")
  if(!digits.length||mode==="Mobile number"&&digits.length!==10)throw Error("Check the number of digits.")
  return [["Digit sum",digits.split("").reduce((a,b)=>a+Number(b),0)],["Root number",reduceNumber(digits.split("").reduce((a,b)=>a+Number(b),0))]]
 }
 const {sun,moon,tropical,rising,planets}=chart(p)
 switch(mode){
 case "Sun sign":return [["Western sun sign",signs[sign(tropical)]],["Vedic sun sign",place(sun)]]
 case "Rashi":return [["Moon sign",place(moon)],["Ruler",rulers[lord[sign(moon)]]]]
 case "Rising sign":return [["Lagna",place(rising)],["Ruler",rulers[lord[sign(rising)]]]]
 case "Nakshatra":return [["Birth star",star(moon)],["Dasha lord",dasha(p,moon)[0][0]]]
 case "Vimshottari Dasha":return dasha(p,moon)
 case "Atmakaraka & Darakaraka":{
  const sorted=rulers.slice().sort((a,b)=>planets[b]%30-planets[a]%30)
  return [["Atmakaraka",sorted[0],place(planets[sorted[0]])],["Darakaraka",sorted[6],place(planets[sorted[6]])]]
 }
 case "Moon phase":{
  const angle=mod(moon-sun)
  return [["Phase",["New moon","Waxing crescent","First quarter","Waxing gibbous","Full moon","Waning gibbous","Last quarter","Waning crescent"][Math.round(angle/45)%8]],["Approx. illumination",Math.round(50*(1-Math.cos(rad*angle)))+"%"],["Tithi",limbs(instant(p))[0]]]
 }
 case "Mangal Dosha":return Object.entries({Lagna:rising,Moon:moon,Venus:planets.Venus}).map(([name,x])=>{
  const h=house(planets.Mars,x)
  return ["Mars from "+name,"House "+h,[1,2,4,7,8,12].includes(h)?"In a traditional Manglik house":"Outside the six Manglik houses"]
 })
 case "Sade Sati":{
  const saturn=chart({...p,date:today,time:"12:00"}).planets.Saturn
  return [["Birth Moon",place(moon)],["Saturn today",place(saturn)],["Current phase",({12:"Rising",1:"Peak",2:"Setting"})[house(saturn,moon)]||"Outside Sade Sati"]]
 }
 case "Kaal Sarp":{
  const arcs=rulers.map(k=>mod(planets[k]-planets.Rahu))
  return [["All seven planets on one side",arcs.every(x=>x<=180)||arcs.every(x=>x>=180)?"Yes":"No"],["Rahu",place(planets.Rahu)],["Ketu",place(planets.Ketu)]]
 }
 default:throw Error("Select a calculator.")
 }
}
