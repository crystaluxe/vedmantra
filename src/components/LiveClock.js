import {useEffect,useState} from 'react';
export default function LiveClock({started,hold,active}){
  const [now,tick]=useState(Date.now);
  const [clock,update]=useState({started,paused:0,hold});
  useEffect(()=>{
    const time=Date.now();
    update(c=>c.started!==started?{started,paused:0,hold}:
      {...c,hold,paused:c.paused+(active&&!hold&&c.hold?Math.max(0,time-c.hold):0)});
    tick(time);
    if(!active)return;
    const timer=setInterval(()=>tick(Date.now()),1000);
    return ()=>clearInterval(timer);
  },[started,hold,active]);
  if(!active)return null;
  const s=Math.max(0,Math.floor((now-started-clock.paused)/1000));
  return <span role="timer" aria-label="Active chat duration" style={{fontVariantNumeric:'tabular-nums',fontWeight:700,whiteSpace:'nowrap'}}>{started?String(Math.floor(s/60)).padStart(2,'0')+':'+String(s%60).padStart(2,'0'):'–:–'}</span>;
}
