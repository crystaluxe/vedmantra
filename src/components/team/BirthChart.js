import {useMemo,useRef,useState} from 'react';
import {matches,resolveCity} from '@/lib/birth-cities.mjs';
import {birthChart} from '@/lib/consultation-chart.mjs';
import ChartMessage from '../ChartMessage';

export default function BirthChart({intake,active,busy,messages,send}) {
  const dialog=useRef(null);
  const retry=useRef(null);
  const [custom,setCustom]=useState(null);
  const [editing,setEditing]=useState(false);
  // Unsubmitted or expired birth details stay local to this room.
  const [manualDate,setDate]=useState('');
  const [manualTime,setTime]=useState('');
  const {date,time,place,name}=intake || {date:manualDate,time:manualTime};
  const today=new Date(Date.now()+19800000).toISOString().slice(0,10);
  const ready=date && time && date>='1900-01-01' && date<=today && Date.parse(date+'T'+time+':00+05:30')<=Date.now();
  const [query,search]=useState(place||'');
  const location=useMemo(()=>custom||intake?.location||resolveCity(place),[custom,place,intake?.location]);
  const options=useMemo(()=>matches(query,true),[query]);
  const chart=useMemo(()=>ready?birthChart({date,time},location):null,[date,time,location,ready]);
  const sent=chart && messages.some(m=>m.role==='advisor' && m.body===chart.body);
  function share(){
    if(!active||busy||!chart||sent)return;
    if(retry.current?.body!==chart.body) retry.current={body:chart.body,key:crypto.randomUUID()};
    if(dialog.current.open)dialog.current.close();
    send(retry.current);
  }
  const button=<button type="button" className="gold" disabled={!active||busy||!chart||sent} onClick={share}>
    {sent?'Chart sent':'Send Chart'}
  </button>;
  return <div className="vm-birth">
    <div className="line">
      <button type="button" onClick={()=>dialog.current.showModal()}>{location || !intake?'View Chart':'Choose birth city'}</button>
      {button}
    </div>
    {!intake && !chart && <span>Open View Chart to enter the birth date, time and city.</span>}
    {!active && !sent && <span>Sending is available during the active consultation.</span>}
    <dialog ref={dialog} aria-label="Birth chart">
      <div className="line"><h2>Birth chart · D1</h2><button type="button" onClick={()=>dialog.current.close()}>Close</button></div>
      {intake ? <p>{name} · {date} · {time} · {place}</p> : <div className="manual-chart">
        <p>Use details provided by the customer. They are cleared when you leave this chat.</p>
        <label>Birth date<input type="date" min="1900-01-01" max={today} value={manualDate} onChange={e=>setDate(e.target.value)}/></label>
        <label>Birth time (IST)<input type="time" value={manualTime} onChange={e=>setTime(e.target.value)}/></label>
      </div>}
      {(!location||editing)?<>
        <label>Birth city in India
          <input type="search" value={query} placeholder="City, state" onChange={e=>search(e.target.value)}/>
        </label>
        <div className="vm-city-options">
          {options.map(city=><button type="button" key={city.latitude+','+city.longitude}
            onClick={()=>{setCustom(city);setEditing(false)}}>{city.label}</button>)}
        </div>
        {query.trim() && !options.length && <p>Check the spelling or choose the nearest known city. Confirm the location with the customer before sharing.</p>}
        {location && <button type="button" onClick={()=>setEditing(false)}>Cancel</button>}
      </>:<>
        <div className="line"><span>{location.label} · IST</span>
          <button type="button" onClick={()=>{search('');setEditing(true)}}>Change city</button></div>
        {chart?<ChartMessage body={chart.body} preview/>:<p role="alert">Enter a valid birth date and time to preview the chart.</p>}
        <div className="line"><span>Only the chart is shared.</span>{button}</div>
      </>}
      <small>City data adapted from <a href="https://www.geonames.org/" target="_blank" rel="noreferrer">GeoNames</a> · <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noreferrer">CC BY 4.0</a></small>
    </dialog>
  </div>;
}
