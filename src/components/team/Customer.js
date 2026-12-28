import {useState,useEffect,useRef} from 'react'
const money=n=>'₹'+Number(n||0).toLocaleString('en-IN')
const stamp=d=>new Date(d).toLocaleString('en-IN',{timeZone:'Asia/Kolkata',dateStyle:'medium',timeStyle:'short'})
export default function Customer({person,call,close,credit,recovery}){
 const dialog=useRef(),request=useRef(),changed=useRef(false)
 const [view,setView]=useState(recovery?'Checkouts':'Payments'),[page,setPage]=useState(0),[version,refresh]=useState(0)
 const [data,set]=useState(null),[error,fail]=useState(''),[note,write]=useState(''),[busy,lock]=useState(false)
 const customer=person.id
 function tab(v){setView(v);setPage(0)}
 useEffect(()=>{const el=dialog.current;el.showModal();return ()=>el.close()},[])
 useEffect(()=>{
  let stop=false
  fail('');set(null)
  call('adminCustomer',{customer,view,page}).then(x=>{if(!stop)set(x)}).catch(e=>{if(!stop)fail(e.message)})
  return ()=>{stop=true}
 },[customer,view,page,call,version])
 async function save(kind,detail){
  if(busy||!detail.trim())return
  if(request.current?.kind!==kind||request.current.detail!==detail)request.current={kind,detail,customer,ref:crypto.randomUUID()}
  lock(true);fail('')
  try{
   await call('adminActivity',request.current)
   request.current=null;changed.current=true
   if(kind==='Reviewed'){close(true);return}
   if(kind==='Note')write('')
   tab('Activity');refresh(v=>v+1)
  }catch(e){fail(e.message)}finally{lock(false)}
 }
 const info=data?.info
 return <dialog ref={dialog} className="crm-sheet" aria-label="Customer history" onCancel={e=>{e.preventDefault();if(!busy)close(changed.current)}}>
  <div className="line"><div><small>Customer #{customer}</small><h2>{person.name||'Customer'} · {person.phone||'No phone'}</h2></div>
   <button disabled={busy} onClick={()=>close(changed.current)}>Close</button></div>
  {error&&<p role="alert">{error}</p>}
  {info&&<>
   <p>Joined {stamp(info.signup)} · Last recorded activity {stamp(info.latest)} IST · Latest checkout {info.channel||'—'}</p>
   <div className="ops-values">{[['Balance',money(info.balance)],['Net recharges',money(info.net)],['Billed spend',money(info.spend)],['Sessions',info.sessions]].map(([k,v])=><div key={k}>{k}<b>{v}</b></div>)}</div>
   <div className="line">
    <label>Segment <select disabled={busy} value={info.segment||'Unassigned'} onChange={e=>save('Segment',e.target.value)}>{['Unassigned','VIP','New','Returning','Inactive'].map(x=><option key={x}>{x}</option>)}</select></label>
    <button disabled={busy} onClick={()=>credit(info)}>Credit wallet</button>
    {recovery&&<button disabled={busy} onClick={()=>save('Reviewed','Recharge reviewed')}>Mark reviewed</button>}
   </div>
  </>}
  <form className="ops-note" onSubmit={e=>{e.preventDefault();save('Note',note.trim())}}>
   <input aria-label="Internal note" placeholder="Internal note · visible to staff with customer access" maxLength={500} value={note} disabled={busy} onChange={e=>write(e.target.value)}/>
   <button className="gold" disabled={busy||!note.trim()}>Save note</button>
  </form>
  <nav>{['Payments','Consultations','Checkouts','Credits','Activity'].map(v=><button key={v} aria-pressed={view===v} onClick={()=>tab(v)}>{v}</button>)}</nav>
  {!data&&!error&&<p>Loading history…</p>}
  {data&&!data.items.length&&<p>No records here.</p>}
  {data?.items.map((x,i)=><div className="ops-event" key={i}><div><b>{x.label}</b> · {stamp(x.at)}<p>{x.detail}</p></div>{x.amount!=null&&<strong>{money(x.amount)}</strong>}</div>)}
  {(page>0||data?.more)&&<div className="line"><button disabled={!page} onClick={()=>setPage(page-1)}>Previous</button>{page+1}<button disabled={!data?.more} onClick={()=>setPage(page+1)}>Next</button></div>}
 </dialog>
}
export function Analysis({data}){
 const s=data?.summary,b=data?.business
 if(!b)return null
 const delta=Number(s.gross)-Number(s.refunds)-Number(b.previous)
 return <div className="vm-breakdown">
  <div className="desk-card"><small>Paid consultations</small><h2>{money(b.fees)} platform fees</h2>
   <p>{money(b.payable)} astrologer share · {b.consultations} billed sessions</p>
   <p>Net recharges {delta>0?'+':''}{money(delta)} vs prior period · {b.repeat} customers paid more than once.</p>
   <h3>New customer funnel</h3>
   {[['Signups',s.signups],['Recharged',b.new_paid],['Billed chat after recharge',b.new_chat]].map(([label,n])=><div className="line" key={label}>{label}<strong>{n} · {+s.signups?Math.round(n*100/s.signups)+'%':'—'}</strong></div>)}
   <p>Only customers who signed up and completed each step within these dates.</p>
  </div>
  <div className="desk-card"><small>By checkout start date</small><h2>Channel performance</h2>
   {data.channels.map(x=><div className="ops-event" key={x.channel}><div><b>{x.channel}</b><p>{x.paid} of {x.attempts} paid</p></div><strong>{money(x.gross)}</strong></div>)}
   {!data.channels.length&&<p>No recorded checkouts.</p>}
   <p>Gross payments. Older records may identify only the provider.</p>
  </div>
 </div>
}
