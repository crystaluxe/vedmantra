import {useState,useEffect} from 'react';

const aliases={bangalore:'bengaluru',bombay:'mumbai',calcutta:'kolkata',madras:'chennai',gurgaon:'gurugram',allahabad:'prayagraj',cochin:'kochi',banaras:'varanasi'};
const common=['Mumbai, Maharashtra','Delhi, Delhi','Bengaluru, Bangalore Urban, Karnataka','Hyderabad, Telangana','Chennai, Tamil Nadu','Kolkata, West Bengal'];
export function BirthCity(){
 const [text,set]=useState(''), [open,show]=useState(false),[bucket,load]=useState(null);
 const raw=text.trim().toLowerCase();
 const alias=Object.keys(aliases).find(k=>raw.length>=3&&k.startsWith(raw));
 const q=alias?aliases[alias]:raw;
 const prefix=/^[a-z]{2}/.test(q)?q.slice(0,2):'';
 useEffect(()=>{
   if(!prefix||!open)return;
   const controller=new AbortController();
   fetch('/places/vmcities_'+prefix+'.txt',{signal:controller.signal}).then(r=>r.ok?r.text():'')
    .then(s=>{if(!controller.signal.aborted)load({prefix,rows:s.split('\n')})})
    .catch(()=>{if(!controller.signal.aborted)load({prefix,rows:[]})});
   return ()=>controller.abort();
 },[prefix,open]);
 const rows=prefix?(bucket?.prefix===prefix?bucket.rows:[]):common;
 const options=rows.filter(v=>v&&v.toLowerCase().startsWith(q)).sort((a,b)=>Number(b.split(',')[0].toLowerCase()===q)-Number(a.split(',')[0].toLowerCase()===q)).slice(0,10);
 return <div onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget))show(false)}}>
   <label className="grid gap-1">Birth city
     <input className="border rounded-xl p-3 min-w-0 w-full bg-[#fffcf4]" name="place" required maxLength={100} autoComplete="off" placeholder="Search city or town" value={text} onChange={e=>{set(e.target.value);show(true)}} onFocus={()=>show(true)} onKeyDown={e=>{if(e.key==='Escape')show(false)}} aria-expanded={open} aria-controls="city-options" role="combobox" aria-autocomplete="list"/>
   </label>
   {open&&<div id="city-options" role="listbox" aria-label="Indian cities" className="max-h-44 overflow-y-auto rounded-xl border border-amber-200 bg-white">
    {options.map(v=><button type="button" key={v} role="option" aria-selected={text===v} onMouseDown={e=>e.preventDefault()} onClick={()=>{set(v);show(false)}} className="block w-full text-left px-3 py-2 hover:bg-amber-50 focus:bg-amber-50"><b>{v.split(',')[0]}</b>{v.slice(v.indexOf(','))}</button>)}
    {!options.length&&<p className="p-2">{!prefix?'Type two letters':bucket?.prefix!==prefix?'Searching…':'City missing? Enter the place manually.'}</p>}
    <small className="block p-2">Places adapted from <a href="https://www.geonames.org/" target="_blank" rel="noreferrer">GeoNames</a> · CC BY 4.0</small>
   </div>}
 </div>
}
export function BirthDigits({date=false}){
 const [value,set]=useState('');
 const format=s=>s.replace(/\D/g,'').slice(0,date?8:4).replace(/^(\d{2})(\d)/,date?'$1/$2':'$1:$2').replace(/^(\d\d\/\d\d)(\d)/,'$1/$2');
 return <label className="grid gap-1 min-w-0">{date?'Birth date':'Time (24h)'}
  <input className="rounded-xl border bg-[#fffcf4] p-3 min-w-0 w-full tabular-nums" value={value} name={date?'date':'time'} required autoComplete="off" inputMode="numeric" placeholder={date?'DD/MM/YYYY':'HH:MM'} pattern={date?'[0-9]{2}/[0-9]{2}/[0-9]{4}':'([01][0-9]|2[0-3]):[0-5][0-9]'} onChange={e=>{
    const t=e.target,raw=t.value,pos=t.selectionStart,formatted=format(raw);
    const caret=format(raw.slice(0,pos)).length;
    set(formatted);requestAnimationFrame(()=>{if(t.value===formatted)t.setSelectionRange(caret,caret)});
  }}/>
 </label>
}
