import {mergeStatus, replyState, temporary} from '@/lib/inbox.mjs'
import {elapsed, useClock} from './QueueClock'
import useRoomSignals from '../useRoomSignals'
import {useState,useEffect,useRef,useCallback} from 'react'
import {FiGrid,FiActivity,FiMessageCircle,FiUsers,FiSun,FiCreditCard,FiRotateCcw,FiShield,FiMenu,FiSearch,FiBell,FiBellOff,FiList} from 'react-icons/fi'

const links=[
 ['overview','Overview',FiGrid],['live','Live operations',FiActivity],['chat','Inbox',FiMessageCircle],
 ['customers','Customers',FiUsers],['team','Astrologers',FiSun],
 ['wallet','Recharges',FiCreditCard],['recovery','Recovery',FiRotateCcw],['audit','Financial log',FiList],['access','Team access',FiShield]
]
export function Navigation({tab,go,count,canManage}){
 const [compact,toggle]=useState(false),[term,search]=useState('')
 return <aside className={'ops-nav'+(compact?' ops-small':'')}>
  <button className="ops-toggle" aria-label="Toggle sidebar" aria-expanded={!compact} onClick={()=>toggle(!compact)}><FiMenu/><span>Workspace</span></button>
  <form onSubmit={e=>{e.preventDefault();go('customers',{query:term.trim()});search('')}}>
   <input aria-label="Find customer" maxLength={100} placeholder="Find customer…" value={term} onChange={e=>search(e.target.value)}/>
   <button aria-label="Search customers"><FiSearch/></button>
  </form>
  <nav aria-label="Dashboard sections">{links.filter(([id])=>id!=='access'||canManage).map(([id,name,Icon])=>
   <button key={id} title={name} aria-label={name} aria-pressed={id===tab} onClick={()=>go(id)}><Icon/><span>{name}</span>{id==='chat'&&<b>{count??'…'}</b>}</button>
  )}</nav>
 </aside>
}
export function Live({chats,profiles,open,audio,enable}){
 const now=useClock(true),[filter,choose]=useState('All')

 const active=chats?.filter(x=>x.status==='ACTIVE')||[]
 const state=replyState
 const since=x=>x.incoming?x.recent:x.started
 const list=(chats||[]).filter(x=>filter==='All'||state(x)===filter).sort((a,b)=>Number(state(a)==='Replied')-Number(state(b)==='Replied')||since(a)-since(b))
 const online=profiles?.filter(x=>x.online)
 return <div className="vm-insights">
  <div className="line"><div><small>Updates every 8 seconds</small><h1>Live operations</h1></div>
   <button aria-pressed={audio} onClick={enable}>{audio?<FiBell/>:<FiBellOff/>} Sound {audio?'on':'off'}</button></div>
  {!chats&&<p role="alert">Queue unavailable. Reconnecting…</p>}
  <div className="vm-kpis">{['All','Waiting','Needs reply','Replied','No messages'].map(k=><button key={k} aria-pressed={k===filter} onClick={()=>choose(k)}>
   <span>{k==='All'?'Open chats':k}</span><b>{chats?chats.filter(x=>k==='All'||state(x)===k).length:'—'}</b></button>)}</div>
  <div className="ops-live">
   <div className="desk-card"><h2>Consultations</h2>
    {list.map(x=><button className="ops-case" key={x.id} onClick={()=>open(x)}>
     <span><b>{x.customer}</b><em>{x.name} · #{x.id}</em></span><span>{state(x)}<em>{elapsed(now-since(x))} {x.incoming?'since message':x.status==='QUEUED'?'in queue':'in session'}</em></span>
    </button>)}
    {chats&&!list.length&&<p>No chats in this view.</p>}
   </div>
   <div className="desk-card"><small>Workload</small><h2>{online?.length??'—'} online</h2>
    {online?.map(a=><div key={a.id} className="line"><b>{a.name}</b><p>{active.filter(x=>x.canonical===a.id).length} active · {chats?.filter(x=>x.canonical===a.id&&x.status==='QUEUED').length??'—'} waiting</p></div>)}
   </div>
  </div>
 </div>
}
export function useOperations(call,enabled,inbox=false){
 const [rows,setRows]=useState(null),[problem,report]=useState('')
 const retry=useCallback(()=>refresh(n=>n+1),[])
 const [chats,set]=useState(null),[profiles,roster]=useState(null),[audio,enable]=useState(false)
 const version=useRef(0)
 const [revision,refresh]=useState(0)
 const {binding}=useRoomSignals('operations',enabled,()=>refresh(n=>n+1))
 const update=useCallback((id,status,message)=>{
   version.current++
   const change=x=>mergeStatus(x,id,status,message)
   setRows(items=>items?.map(change)??null)
   set(items=>items?.map(change).filter(x=>x.status!=='ENDED')??null)
 },[])
 const sound=useRef(null),prior=useRef(null)
 function chime(){
  const ctx=sound.current
  if(!ctx||ctx.state!=='running')return
  const o=ctx.createOscillator(),gain=ctx.createGain()
  o.frequency.value=740;gain.gain.value=.08;gain.gain.exponentialRampToValueAtTime(.001,ctx.currentTime+.32)
  o.connect(gain).connect(ctx.destination);o.start();o.stop(ctx.currentTime+.33)
 }
 async function toggle(){
  if(audio){enable(false);return}
  try{sound.current??=new AudioContext();await sound.current.resume();chime();enable(true)}
  catch{window.alert('Sound is unavailable in this browser.')}
 }
 useEffect(()=>()=>{sound.current?.close()},[])
 useEffect(()=>{
  if(!enabled)return
  let stop=false,timer
  async function poll(){
   try{
    const before=version.current
    const [result,staff]=await Promise.all([call('staffList',inbox?{}:{live:true},binding.current),call('staffProfiles')])
    if(stop)return
    if(before!==version.current){timer=setTimeout(poll,8000);return}
    report('')
    setRows(inbox?result.chats:null)
    const next=result.chats.filter(x=>['ACTIVE','QUEUED'].includes(x.status))
    const ids=next.filter(x=>x.status==='QUEUED'||x.incoming).map(x=>x.id+'-'+(x.recent||x.status))
    if(audio&&prior.current&&ids.some(id=>!prior.current.has(id)))chime()
    prior.current=new Set(ids);set(next);roster(staff.profiles)
   }catch(error){
     if(stop)return
     if(!temporary(error)){set(null);setRows(null);roster(null)}
     report(temporary(error)?'Connection interrupted. Retrying automatically…':error.message)
     if(error.status===429){timer=setTimeout(poll,30000);return}
   }
   if(!stop)timer=setTimeout(poll,8000)
  }
  poll();return ()=>{stop=true;clearTimeout(timer)}
 },[call,enabled,audio,revision,binding,inbox])
 return {chats,profiles,audio,enable:toggle,update,rows,problem,retry}
}
