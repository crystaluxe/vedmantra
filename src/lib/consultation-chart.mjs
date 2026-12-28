import { chart, sign, house, star, rashi, cities, lat, lon } from './jyotish.mjs';

const aliases = { 'new delhi':'delhi', bombay:'mumbai', bangalore:'bengaluru',
  calcutta:'kolkata', madras:'chennai', banaras:'varanasi', cochin:'kochi' };

export function birthplace(place) {
  const [name,...parts] = place.trim().toLowerCase().split(/\s*,\s*/);
  if (parts.some(x => x && x !== 'india' && !states.has(x))) return null;
  const i = cities.findIndex(city => city.toLowerCase() === (Object.hasOwn(aliases,name) ? aliases[name] : name));
  if (i < 0 || parts.some(x=>x && x!=='india' && x!==regions[i])) return null;
  return { latitude:lat[i], longitude:lon[i], offset:5.5 };
}

const regions = 'madhya pradesh|delhi|maharashtra|karnataka|west bengal|tamil nadu|telangana|maharashtra|gujarat|rajasthan|uttar pradesh|chandigarh|madhya pradesh|madhya pradesh|bihar|uttar pradesh|gujarat|kerala|assam|maharashtra'.split('|');
const states = new Set(regions);
const header = 'Kundli · D1 · Whole sign';
const bodies = ['Sun','Moon','Mercury','Venus','Mars','Jupiter','Saturn','Rahu','Ketu'];
const degree = pos => (Math.floor(pos % 30 * 100) / 100).toFixed(2)+'°';

export function birthChart(intake, location) {
  if(!intake || !location) return null;
  const {date,time} = intake;
  if(!/^\d{4}-\d\d-\d\d$/.test(date)||!/^([01]\d|2[0-3]):[0-5]\d$/.test(time) ||
    ['latitude','longitude','offset'].some(k=>!String(location[k]??'').trim())) return null;
  try {
    const c = chart({...location,date,time});
    const rows = Array.from({length:12},(_,i)=>({
      sign:(sign(c.rising)+i)%12,
      planets:Object.entries(c.planets).filter(([,v])=>house(v,c.rising)===i+1)
        .map(([k,v])=>k+' '+degree(v))
    }));
    const summary = 'Lagna '+rashi[sign(c.rising)]+' '+degree(c.rising)+' · Moon '+rashi[sign(c.moon)];
    const lunar = star(c.moon);
    // A standalone readable message for mobile clients. No raw intake data or links.
    const body = [header,summary,lunar,...rows.map((r,i)=>
      'H'+(i+1)+' '+rashi[r.sign]+' · '+(r.planets.join(', ')||'—'))].join('\n');
    return {summary,lunar,rows,body};
  } catch { return null; }
}

export function readChart(body) {
  if(typeof body!=='string'||!body.startsWith(header+'\n')||body.length>1500) return null;
  const [,summary,lunar,...lines]=body.split('\n');
  if(lines.length!==12 || !summary.startsWith('Lagna ') || !lunar.includes(' · Pada ')) return null;
  const rows=[],seen=new Set();
  for(const line of lines){
    const [label,values,...rest]=line.split(' · ');
    const index=rashi.findIndex(s=>label==='H'+(rows.length+1)+' '+s);
    if(!values||rest.length||index<0||(rows.length && index!==(rows[0].sign+rows.length)%12))return null;
    const planets=values==='—'?[]:values.split(', ');
    for(const entry of planets){
      const [name,angle,...extra]=entry.split(' ');
      if(extra.length||!bodies.includes(name)||seen.has(name)||!/^([12]?\d)\.\d\d°$/.test(angle)) return null;
      seen.add(name);
    }
    rows.push({sign:index,planets});
  }
  return seen.size===bodies.length?{summary,lunar,rows,body}:null;
}
