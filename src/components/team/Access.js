import {useState,useEffect,useCallback} from "react";
const roles={
  limited:["Limited","View overview totals and trends only."],
  full:["Full","Manage customers, credits, payments reporting, astrologers and chats."],
  admin:["Admin","Full access plus permission to add, change or remove team members."]
};
export default function Access({call}){
  const [members,setMembers]=useState(null),[error,fail]=useState(""),[busy,lock]=useState(false);
  const [draft,edit]=useState(null),[confirming,review]=useState(false),[notice,say]=useState("");
  const refresh=useCallback(async()=>{
    try{setMembers((await call("adminUsers")).members)}
    catch(e){setMembers(null);fail(e.message)}
  },[call]);
  useEffect(()=>{refresh()},[refresh]);
  function open(person){
    say("");fail("");review(false);
    edit({phone:person?.phone||"+91",previous:person?.permission||null,permission:person?.permission||"limited"});
  }
  async function save(e){
    e.preventDefault();
    if(!confirming){review(true);return}
    if(busy)return;
    lock(true);fail("");
    try{
      await call("adminPermission",draft);
      say("Access updated for "+draft.phone+".");edit(null);
      await refresh();
    }catch(e){fail(e.message);review(false);await refresh()}
    finally{lock(false)}
  }
  return <div className="vm-insights vm-access">
    <div className="line"><h1>Team access</h1><button className="gold" disabled={busy||!!draft} onClick={()=>open()}>+ Add user</button></div>
    <p>Sign in with your own phone at <a href="/partner/desk">vedmantra.one/partner/desk</a>.</p>
    <div className="vm-roles">{Object.values(roles).map(([label,text])=><div key={label}><b>{label}</b><p>{text}</p></div>)}</div>
    {error&&<p role="alert">{error}</p>}{notice&&<p role="status">{notice}</p>}
    {draft&&<form className="desk-card" onSubmit={save}>
      <h2>{confirming?"Confirm access change":draft.previous?"Edit team member":"Add a verified user"}</h2>
      {confirming?<p><b>{draft.phone}</b> · {roles[draft.previous]?.[0]||"No access"} → {roles[draft.permission]?.[0]||"No access"}<br/>{roles[draft.permission]?.[1]||"This removes dashboard access only. Their customer account and wallet stay intact."}</p>:<>
        <p>Ask the user to sign in once at /partner/desk before adding their number.</p>
        <label>Mobile number<input type="tel" required pattern="[+]91[6-9][0-9]{9}" readOnly={!!draft.previous} value={draft.phone} onChange={e=>edit({...draft,phone:e.target.value.replace(/\s/g,"").replace(/^([6-9]\d{9})$/,"+91$1")})}/></label>
        <label>Permission<select value={draft.permission} onChange={e=>edit({...draft,permission:e.target.value})}>
          {Object.entries(roles).map(([key,[label]])=><option key={key} value={key}>{label}</option>)}
        </select></label></>}
      <div className="line"><button type="button" disabled={busy} onClick={()=>edit(null)}>Cancel</button>
      {!confirming&&draft.previous&&<button type="button" className="remove" onClick={()=>{edit({...draft,permission:null});review(true)}}>Remove access</button>}
      <button className="gold" type="submit" disabled={busy||draft.permission===draft.previous}>{busy?"Saving…":confirming?"Confirm change":"Review change"}</button></div>
    </form>}
    <div className="desk-card desk-members"><h2>Team members</h2>{members?.map(m=><div className="desk-member" key={m.phone}>
      <div><b>{m.name||m.phone}{m.self?" (you)":""}</b>{m.name&&<p>{m.phone}</p>}</div>
      <strong className="desk-badge">{roles[m.permission]?.[0]||"Owner"}</strong>
      {m.self||m.permission==="owner"?<small>Protected</small>:<button disabled={busy||!!draft} onClick={()=>open(m)}>Edit access</button>}
    </div>)}{!members&&!error&&"Loading members…"}{error&&<button onClick={()=>{fail("");refresh()}}>Refresh</button>}</div>
  </div>
}
