// Indian populated places from GeoNames IN.zip, filtered to administrative
// centres and populated localities with reported population, sorted by population.
// https://download.geonames.org/export/dump/ — CC BY 4.0 https://creativecommons.org/licenses/by/4.0/
import rows from './india-places.json' with {type:'json'};
import {birthplace} from './consultation-chart.mjs';

const normalize = s => String(s??'').normalize('NFKD').replace(/\p{M}/gu,'')
  .toLowerCase().replace(/\./g,'').replace(/[^\p{L}\p{N}]+/gu,' ').trim();
const codes = 'AN AP AR AS BR CH CG DL GA GJ HR HP JK JH KA KL LA LD MP MH MN ML MZ NL OD PY PB RJ SK TN TS TR UP UK WB'.toLowerCase().split(' ');
const states = 'Andaman and Nicobar Islands|Andhra Pradesh|Arunachal Pradesh|Assam|Bihar|Chandigarh|Chhattisgarh|Delhi|Goa|Gujarat|Haryana|Himachal Pradesh|Jammu and Kashmir|Jharkhand|Karnataka|Kerala|Ladakh|Lakshadweep|Madhya Pradesh|Maharashtra|Manipur|Meghalaya|Mizoram|Nagaland|Odisha|Puducherry|Punjab|Rajasthan|Sikkim|Tamil Nadu|Telangana|Tripura|Uttar Pradesh|Uttarakhand|West Bengal'.split('|').map(normalize);
const regions = new Map([...states.map((s,i)=>[codes[i],s]), ...states.map(s=>[s,s]),
  ['orissa','odisha'],['ct','chhattisgarh'],['chattisgarh','chhattisgarh'],['uttaranchal','uttarakhand'],['tg','telangana']]);
const aliases = new Map(Object.entries({
  bangalore:'bengaluru',bombay:'mumbai',calcutta:'kolkata',madras:'chennai',banaras:'varanasi',
  cochin:'kochi',gurgaon:'gurugram',allahabad:'prayagraj',poona:'pune',baroda:'vadodara',
  'नई दिल्ली':'new delhi','दिल्ली':'delhi','रायपुर':'raipur','रायगढ़':'raigarh','मुंबई':'mumbai','कोलकाता':'kolkata'
}));
const places=rows.map(([city,state,district,latitude,longitude])=>({
  name:normalize(city),state:normalize(state),district:normalize(district),
  label:[city,district && district!==city ? district : '',state].filter(Boolean).join(', '),
  latitude,longitude,offset:5.5
}));

export function matches(place, partial=false) {
  let [name,...parts]=String(place??'').split(/[,;()]+/).map(normalize).filter(Boolean);
  if(!name)return [];
  name=name.replace(/\s+india$/,'');
  if(parts.at(-1)==='india')parts.pop();
  if(!parts.length){
    for(const [suffix,state] of regions) {
      if(name.endsWith(' '+suffix) && name!=='new delhi'){
        parts=[state];name=name.slice(0,-suffix.length-1);break;
      }
    }
  }
  name=aliases.get(name)||name;
  const results=places.filter(p=>p.name===name && parts.every(x=>(regions.get(x)||x)===p.state||x===p.district));
  if(results.length || !partial || name.length<2)return results;
  return places.filter(p=>p.name.startsWith(name) && parts.every(x=>p.state.startsWith(regions.get(x)||x))).slice(0,12);
}

export function resolveCity(place) {
  const choices=matches(place);
  if(choices.length>1)return null;
  const known=birthplace(String(place??''));
  if(choices.length===1)return {...choices[0],...known};
  return known && {...known,label:String(place)};
}
