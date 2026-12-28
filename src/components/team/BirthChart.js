import {useMemo,useRef,useState} from 'react';
import {birthChart,birthplace} from '@/lib/consultation-chart.mjs';
import ChartMessage from '../ChartMessage';

export default function BirthChart({intake,active,busy,messages,send}) {
  const dialog=useRef(null);
  const retry=useRef(null);
  const [custom,setCustom]=useState(null);
  const [editing,setEditing]=useState(false);
  const {date,time,place,name}=intake;
  const location=useMemo(()=>custom||birthplace(place),[custom,place]);
  const chart=useMemo(()=>birthChart({date,time},location),[date,time,location]);
  const sent=chart && messages.some(m=>m.role==='advisor' && m.body===chart.body);
  const [invalid,setInvalid]=useState(false);
  function apply(e){
    e.preventDefault();
    const values=Object.fromEntries(new FormData(e.currentTarget));
    if(!birthChart({date,time},values))return setInvalid(true);
    setInvalid(false);
    setCustom(values);
    setEditing(false);
  }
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
      <button type="button" onClick={()=>dialog.current.showModal()}>{chart?'View Chart':'Set birthplace'}</button>
      {button}
    </div>
    {!active && !sent && <span>Sending is available during the active consultation.</span>}
    <dialog ref={dialog} aria-label="Birth chart">
      <div className="line"><h2>Birth chart · D1</h2><button type="button" onClick={()=>dialog.current.close()}>Close</button></div>
      <p>{name} · {date} · {time} · {place}</p>
      {(!chart||editing)?<form onSubmit={apply}>
        <p>Confirm the birth coordinates and UTC offset at the time of birth.</p>
        {['latitude','longitude','offset'].map((k,i)=><label key={k}>
          {['Latitude (° north)','Longitude (° east)','UTC offset in hours (India +5.5)'][i]}
          <input name={k} type="number" step="any" required min={[-90,-180,-12][i]} max={[90,180,14][i]} defaultValue={location?.[k]??''}/>
        </label>)}
        {invalid&&<p role="alert">Check birth details and coordinates.</p>}
        <div className="line"><button className="gold">Calculate chart</button>
          {chart&&<button type="button" onClick={()=>setEditing(false)}>Cancel</button>}</div>
      </form>:<>
        <div className="line"><span>{location.latitude}°, {location.longitude}° · UTC {Number(location.offset)>=0?'+':''}{location.offset}</span>
          <button type="button" onClick={()=>setEditing(true)}>Adjust</button></div>
        <ChartMessage body={chart.body} preview/>
        <div className="line"><span>Only the chart is shared.</span>{button}</div>
      </>}
    </dialog>
  </div>;
}
