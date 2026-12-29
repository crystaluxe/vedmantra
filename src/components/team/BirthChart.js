import {useMemo,useRef,useState} from 'react';
import {matches,resolveCity} from '@/lib/birth-cities.mjs';
import {birthChart} from '@/lib/consultation-chart.mjs';
import ChartMessage from '../ChartMessage';

export default function BirthChart({intake,active,busy,messages,send}) {
  const dialog=useRef(null);
  const retry=useRef(null);
  const [custom,setCustom]=useState(null);
  const [editing,setEditing]=useState(false);
  const {date,time,place,name}=intake;
  const [query,search]=useState(place||'');
  const location=useMemo(()=>custom||resolveCity(place),[custom,place]);
  const options=useMemo(()=>matches(query,true),[query]);
  const chart=useMemo(()=>birthChart({date,time},location),[date,time,location]);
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
      <button type="button" onClick={()=>dialog.current.showModal()}>{location?'View Chart':'Choose birth city'}</button>
      {button}
    </div>
    {!active && !sent && <span>Sending is available during the active consultation.</span>}
    <dialog ref={dialog} aria-label="Birth chart">
      <div className="line"><h2>Birth chart · D1</h2><button type="button" onClick={()=>dialog.current.close()}>Close</button></div>
      <p>{name} · {date} · {time} · {place}</p>
      {(!location||editing)?<>
        <label>Birth city in India
          <input type="search" value={query} placeholder="City, state" onChange={e=>search(e.target.value)}/>
        </label>
        <div className="vm-city-options">
          {options.map(city=><button type="button" key={city.latitude+','+city.longitude}
            onClick={()=>{setCustom(city);setEditing(false)}}>{city.label}</button>)}
        </div>
        {!options.length && <p>Check the spelling or choose the nearest known city. Confirm the location with the customer before sharing.</p>}
        {location && <button type="button" onClick={()=>setEditing(false)}>Cancel</button>}
      </>:<>
        <div className="line"><span>{location.label} · IST</span>
          <button type="button" onClick={()=>{search('');setEditing(true)}}>Change city</button></div>
        {chart?<ChartMessage body={chart.body} preview/>:<p role="alert">Check the birth date and time with the customer.</p>}
        <div className="line"><span>Only the chart is shared.</span>{button}</div>
      </>}
      <small>City data adapted from <a href="https://www.geonames.org/" target="_blank" rel="noreferrer">GeoNames</a> · <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noreferrer">CC BY 4.0</a></small>
    </dialog>
  </div>;
}
