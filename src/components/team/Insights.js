import Customer,{Analysis} from './Customer'
import { useEffect, useState, useRef } from "react";
import { FiRefreshCw, FiSearch, FiPlus, FiChevronLeft, FiChevronRight } from "react-icons/fi";
const cash = value => "₹" + Number(value || 0).toLocaleString("en-IN");
const when = value => !value?"—":new Date(value).toLocaleString("en-IN", {timeZone:"Asia/Kolkata",day:"numeric",month:"short",year:"numeric",hour:"numeric",minute:"2-digit"});
const day = (offset=0) => new Date(Date.now()+19800000-offset*86400000).toISOString().slice(0,10);
const labels = {customers:"All customers",signups:"Signups",attempts:"Checkout attempts",payments:"Payments",credits:"Manual credits"};
function Credit({person,call,close}) {
  const [draft,setDraft]=useState(null),[busy,setBusy]=useState(false),[error,setError]=useState("");
  const dialog=useRef(null),lock=useRef(false);
  useEffect(()=>{dialog.current.showModal()},[]);
  async function submit(e){
    e.preventDefault();
    if(lock.current)return;
    if(!draft){
      const data=new FormData(e.currentTarget), reason=data.get("reason").trim();
      if(reason.length<3){setError("Add a reason for this credit.");return}
      setDraft({ref:crypto.randomUUID(),customer:person.id,amount:Number(data.get("amount")),expected:person.balance,reason});
      setError("");return;
    }
    lock.current=true;setBusy(true);
    try{
      const result=await call("adminCredit",draft);
      close("Added "+cash(draft.amount)+" to #"+person.id+". Balance after credit "+cash(result.balance)+".");
    }catch(e){setError(e.message+" Check Manual credits before creating a new request. Retrying here uses the same reference.")}
    finally{setBusy(false);lock.current=false}
  }
  return <dialog className="vm-credit" ref={dialog} onCancel={e=>{e.preventDefault();if(!busy)close()}}>
    <form className="desk-card editor" onSubmit={submit}>
      <small>Wallet · #{person.id}</small><h2>{person.name || "Customer"} · {person.phone}</h2>
      <p>Current balance {cash(person.balance)}</p>
      {draft ? <div><h2>{cash(person.balance)} → {cash(person.balance+draft.amount)}</h2><p>{draft.reason}</p>
      <p>This adds spendable wallet balance immediately. It won’t charge the customer or count as revenue.</p></div> :
      <><label>Amount in rupees<input name="amount" type="number" min="1" max={2147483647-person.balance} required /></label>
      <label>Reason for the audit log<input name="reason" required minLength={3} maxLength={180}/></label></>}
      {error&&<p role="alert">{error}</p>}
      <div className="line"><button type="button" disabled={busy} onClick={()=>close()}>Cancel</button>
      <button className="gold" type="submit" disabled={busy}>{busy?"Saving…":draft?"Confirm "+cash(draft.amount)+" credit":"Review credit"}</button></div>
    </form>
  </dialog>;
}
export default function Insights({call,tab,navigate,initial={},limited=false}){
  const [profile,show]=useState(null),recovery=tab==="recovery",audit=tab==="audit";
  const overview=tab==="overview",customers=tab==="customers";
  const [filters,set]=useState(()=>({from:day(6),to:day(),mode:overview?"overview":customers?"customers":recovery?"recovery":audit?"ledger":"payments",page:0,query:"",status:"",...initial})),
    [data,load]=useState(null),[error,fail]=useState(""),[person,select]=useState(null),[message,say]=useState("");
  const {from,to,mode,page,query,status}=filters;
  const change=patch=>{if(!overview)load(null);fail("");set(prev=>({...prev,page:0,...patch}))};
  const go=(mode,status="")=>change({mode,status,query:""});
  useEffect(()=>{
    let live=true;
    if(!from||!to||from>to)return;
    const delay=setTimeout(()=>call(overview?"adminOverview":"adminInsights",filters).then(r=>{if(live)load(r)}).catch(e=>{if(live)fail(e.message)}),180);
    return ()=>{live=false;clearTimeout(delay)};
  },[call,filters,from,to,overview]);
  const s=data?.summary||{}, max=Math.max(1,...(data?.trend||[]).map(x=>Math.abs(x.total)));
  const metrics=[
    ["Today",cash(s.today),"payments",day()],["Yesterday",cash(s.yesterday),"payments",day(1)],
    ["Net recharges",cash(Number(s.gross)-Number(s.refunds)),"payments"],["Signups",s.signups,"signups"],
    ["Customers",s.users,"customers"],["Checkout starts",s.attempts,"attempts"],["Dropped",s.dropped,"attempts",null,"Dropped"],["Manual credits",cash(s.manual),"credits"]
  ];
  return <div className="vm-insights">
    <div className="line"><div><small>Vedmantra · India time</small><h1>{overview?"Overview":customers?"Customers":recovery?"Recharge recovery":audit?"Financial log":"Recharges"}</h1></div>
      <button onClick={()=>change({page})}><FiRefreshCw/> Refresh</button></div>
    <div className="dates" hidden={mode==="customers"}>{[["Today",0],["Yesterday",1],["7 days",6],["30 days",29]].map(([title,n])=>
      <button key={title} onClick={()=>change({from:day(n),to:day(n===1?1:0)})}>{title}</button>)}
      <label>From<input type="date" value={from} onChange={e=>change({from:e.target.value})}/></label>
      <label>Through<input type="date" value={to} onChange={e=>change({to:e.target.value})}/></label>
    </div>
    {message&&<p role="status">{message}</p>}
    {(!from||!to||from>to)&&<p role="alert">Choose a valid start and end date.</p>}
    {error&&<p role="alert">{error}</p>}
    {overview&&<>
    <div className="vm-kpis">{metrics.map(([name,value,target,date,filter])=>
      <button key={name} disabled={limited} onClick={()=>navigate(["customers","signups"].includes(target)?"customers":"wallet",{from:date||from,to:date||to,mode:target,status:filter||""})}>
        <span>{name}</span><b>{data?value:"—"}</b></button>)}</div>
    <div className="vm-breakdown">
      <div className="desk-card"><small>Net recharge revenue · IST</small>
        <h2>{cash(s.gross)} gross · {cash(s.refunds)} reversed</h2>
        <p>{s.payments||0} payments from {s.payers||0} customers · Average {cash(s.payments>0?Math.round(s.gross/s.payments):0)}</p>
        <div className="vm-bars">{data?.trend.map(x=><button key={x.day} title={x.day+" · "+cash(x.total)} disabled={limited} onClick={()=>navigate("wallet",{mode:"payments",from:x.day,to:x.day})}>
          <span>{x.day}</span><i style={{width:(100*Math.abs(x.total)/max)+"%"}}/><b>{cash(x.total)}</b></button>)}</div>
        <p>Payment dates, before processing fees. Excludes manual credits. Only days with activity are listed.</p>
      </div>
      <div className="desk-card"><small>Recharge conversion</small>
        <h2>{s.attempts>0?(100*s.converted/s.attempts).toFixed(1)+"%":"—"} · {s.converted||0} paid</h2>
        <p>{s.starters||0} customers started {s.attempts||0} attempts in this period.</p>
        <b>Last step before drop-off</b>
        {data?.exits.map(x=><div className="line" key={x.stage}><p>{x.stage}</p><strong>{x.n}</strong></div>)}
        {data&&!data.exits.length&&<p>No recorded drop-offs.</p>}
        <p>Includes cancellations, failures and attempts inactive for 30 minutes. Pending payments stay separate. Older builds may record only successful payments.</p>
      </div>
    </div>
    {data?.failures && <section className="desk-card">
      <small>Chat starts · Last 90 days available</small>
      <h2>{data.failures.reduce((n,f)=>n+Number(f.attempts),0)} failed attempts</h2>
      <p>Requests that reached the chat service during the selected dates. Repeat attempts count separately.</p>
      {data.failures.map(f=><div className="line" key={f.channel+":"+f.reason}>
        <p><strong>{f.channel}</strong> · {f.reason}</p>
        <span>{f.attempts} attempts · {f.customers} identified customers</span>
      </div>)}
    </section>}
    <Analysis data={data}/>
    </>}
    {!overview&&<div className="desk-card vm-records">
      {recovery?<p>Latest failed, cancelled or abandoned checkout per customer. Newer payments and attempts are excluded. Open a customer to review. No messages are sent.</p>:audit?<p>Recharges, reversals, manual credits and billed minutes · Negative amounts are debits.</p>:<nav>{Object.entries(labels).filter(([key])=>customers===["customers","signups"].includes(key)).map(([key,name])=><button key={key} aria-pressed={key===mode} onClick={()=>go(key)}>{name}</button>)}</nav>}
      <div className="line"><label className="line"><FiSearch/><input aria-label="Search customers" placeholder="Name, phone or ID" value={query} onChange={e=>change({query:e.target.value})}/></label>
        {mode==="attempts"&&<select aria-label="Outcome" value={status} onChange={e=>change({status:e.target.value})}>{["","Dropped","Abandoned","Cancelled","Failed","In progress","Pending","Paid"].map(x=><option key={x} value={x}>{x||"All outcomes"}</option>)}</select>}
        <b>{data?data.count+" records":"—"}</b></div>
      <p>{mode==="customers"?"All signup dates":mode==="attempts"?"By start date · last recorded step and outcome":"Selected dates"} · Times in IST</p>
      <div className="desk-records-grid"><table><thead><tr><th>Customer</th><th>{["customers","signups"].includes(mode)?"Signed up":(mode==="attempts"||recovery)?"Started":"Date"}</th>
      {(mode==="attempts"||recovery)&&<><th>Channel</th><th>Last step</th><th>Outcome</th></>}
      {audit&&<><th>Entry</th><th>Details</th></>}{mode==="payments"&&<th>Provider</th>}{mode==="credits"&&<><th>Admin</th><th>Reason & reference</th></>}
      <th>{["customers","signups"].includes(mode)?"Balance":"Amount"}</th>{!audit&&<th>Wallet</th>}</tr></thead>
      <tbody>{data?.items.map((x,index)=><tr key={index}>
        <td><button className="ops-link" onClick={()=>show(x)}>{x.name||"Customer"} · #{x.id}</button><p>{x.phone||"No phone"}</p></td><td>{when(x.at)}</td>
        {(mode==="attempts"||recovery)&&<><td>{x.channel}</td><td>{x.stage}<p>{when(x.updated)}</p></td><td><span className={x.outcome==="Paid"?"on":""}>{x.outcome}</span></td></>}
        {audit&&<><td>{x.source}</td><td>{x.detail}</td></>}{mode==="payments"&&<td>{x.provider}</td>}{mode==="credits"&&<><td>#{x.actor}</td><td>{x.reason}<p>{x.ref}</p>{cash(x.prior)} → {cash(x.prior+x.amount)}</td></>}
        <td><b>{cash(x.amount??x.balance)}</b></td>{!audit&&<td><button onClick={()=>{select(x);say("")}}><FiPlus/> Credit</button></td>}
      </tr>)}</tbody></table></div>
      {data&&!data.items.length&&<p>No matching records.</p>}
      {!data&&!error&&from&&to&&from<=to&&<p>Loading report…</p>}
      {data&&<div className="line"><button disabled={!page} onClick={()=>change({page:page-1})}><FiChevronLeft/> Previous</button>
      Page {page+1} of {Math.max(1,Math.ceil(data.count/25))}<button disabled={(page+1)*25>=data.count} onClick={()=>change({page:page+1})}>Next <FiChevronRight/></button></div>}
    </div>}
    {profile&&<Customer call={call} person={profile} recovery={recovery} credit={x=>{show(null);select(x)}} close={updated=>{show(null);if(updated)change({page})}}/>}
    {person&&<Credit person={person} call={call} close={msg=>{select(null);if(msg){say(msg);change({page})}}}/>}
  </div>
}
