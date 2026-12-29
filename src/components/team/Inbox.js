import "../chat-sky.css";
import LiveClock from "../LiveClock";
import {mergeStatus,messageUpdate,replyState,temporary} from "@/lib/inbox.mjs";
import useRoomSignals from "../useRoomSignals";
import BirthChart from "./BirthChart";
import ChartMessage from "../ChartMessage";
import WhatsAppAlerts from "../WhatsAppAlerts";
import { useState, useEffect, useRef, useCallback } from "react";
import { FiMessageCircle, FiSend, FiPower } from "react-icons/fi";

import {QueueClock, elapsed, useClock} from "./QueueClock";

function Room({ call, chat, back, onStatus, history, mobile }) {
  const [room, setRoom] = useState(null),
    [body, setBody] = useState(""),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [connection,setConnection] = useState(""),
    [ending, setEnding] = useState(false);
  const seq = useRef(0),
    retry = useRef(null),
    log = useRef(null),
    follow = useRef(true),
    reading = useRef(false),
    lastSeen = useRef(null),
    locked = useRef(false);
  const {binding,typing,signal} = useRoomSignals(chat.id, !room?.ended, () => action("staffRead"));
  const action = useCallback(
    async (op, extra = {}, chartReply = false) => {
      const writing = op !== "staffRead";
      if (locked.current || (!writing && reading.current)) return;
      if (!writing) reading.current=true;
      const turn = ++seq.current;
      if (writing) {
        locked.current = true;
        setBusy(true);
      }
      try {
        const result = await call(op, {
          id: chat.id,
          astrologerId: chat.astrologerId,
          ...extra,
        }, op === "staffRead" ? binding.current : null);
        if (seq.current !== turn) return;
        if (!history && (op === "staffEnd" || (result.ended && !result.paused))) {
          onStatus(chat.id, "ENDED");
          return;
        }
        setConnection("");
        if (!history && !result.queued && !result.recharging && !result.paused) {
          const message=messageUpdate(result);
          const key=result.messages.at(-1)?.id;
          if (chat.status==="QUEUED" || (message && key!==lastSeen.current))
            onStatus(chat.id,"ACTIVE",message);
          lastSeen.current=key;
        }
        setRoom(result);
        if (writing) setError("");
        if (op === "staffSend") {
          follow.current=true;
          if (!chartReply) { setBody(""); retry.current = null; }
        }
      } catch (e) {
        if (seq.current === turn) {
          if (writing) setError(e.message);
          else if (temporary(e)) setConnection("Messages may be outdated. Reconnecting…");
          else { setRoom(null); setConnection(e.message); }
          if (e.status===401 || e.status===403) setRoom(null);
        }
      } finally {
        if (!writing) reading.current=false;
        if (writing) {
          locked.current = false;
          setBusy(false);
        }
      }
    },
    [call, chat.id, chat.astrologerId, chat.status, binding, history, onStatus],
  );
  useEffect(() => {
    let stop = false,
      timer;
    async function poll() {
      await action("staffRead");
      if (!stop) timer = setTimeout(poll, 3200);
    }
    poll();
    return () => {
      stop = true;
      clearTimeout(timer);
    };
  }, [action]);
  useEffect(() => {
    if (log.current && follow.current) log.current.scrollTop = log.current.scrollHeight;
  }, [room?.messages.length]);
  function send(e) {
    e.preventDefault();
    if (!body.trim()) return;
    if (retry.current?.body !== body)
      retry.current = { body, key: crypto.randomUUID() };
    action("staffSend", retry.current);
  }
  const open = room && !history && (!room.ended || room.paused);
  const active = open && !room.queued && !room.ended && !room.recharging && !room.paused;
  return (
    <article className="desk-card room">
      <div className="line">
        <button disabled={busy} onClick={back}>
          ← Inbox
        </button>
        <b>{chat.customer}<small style={{display:"block"}}>{chat.name}{chat.channel && " · "+chat.channel}</small>
          <LiveClock active={!!active} started={room?.started} hold={room?.recharging?room.until-300000:0}/>
          {room?.queued && <QueueClock started={room.started || chat.started}/>}
          {active && <span className="reply-state" data-state={replyState({status:"ACTIVE",...messageUpdate(room)})}>{replyState({status:"ACTIVE",...messageUpdate(room)})}</span>}
        </b>
        {open && (
          <button className="end-chat" disabled={busy} onClick={() => setEnding(!ending)}>
            {ending ? "Cancel" : "End chat"}
          </button>
        )}
      </div>
      {ending && open && (
        <button
          className="danger"
          disabled={busy}
          onClick={() => action("staffEnd")}
        >
          Confirm end consultation
        </button>
      )}
      {room?.intake && (
        <details>
          <summary>Birth details</summary>
          {[
            room.intake.name,
            room.intake.date,
            room.intake.time,
            room.intake.place,
          ].join(" · ")}
        </details>
      )}
      {open && (mobile || room.intake) && <BirthChart
        key={JSON.stringify(room.intake)} intake={room.intake}
        active={active} busy={busy} messages={room.messages}
        send={data=>action("staffSend",data,true)} />}
      <div ref={log} onScroll={({currentTarget:t})=>{follow.current=t.scrollHeight-t.scrollTop-t.clientHeight<48}} className="thread vm-chat-sky" role="log">
        {room?.messages.map((m) => (
          <div key={m.id} className={m.role === "advisor" ? "mine" : ""}>
            <strong className="message-source">{m.role==="advisor"?"Advisor":chat.customer}</strong>
            {m.role==="advisor"?<ChartMessage body={m.body}/>:m.body}
            <time>
              {new Date(m.at).toLocaleTimeString("en-IN", {
                hour: "numeric",
                minute: "2-digit",
              })}
            </time>
          </div>
        ))}
        {active && typing && <p role="status" className="vm-writing">Customer is typing</p>}
        {!room && !error && !connection && "Opening chat…"}
        {room && !room.messages.length && (
          <p>{room.ended ? "No retained messages." : "No messages yet."}</p>
        )}
      </div>
      {connection && <div className="sync-note" role="status">{connection}
        <button onClick={()=>action("staffRead")}>Retry</button>
      </div>}
      {error && (
        <p role="alert">
          {error}
          <button onClick={() => setError("")}>Dismiss</button>
        </p>
      )}
      {room?.queued && (
        <button
          className="gold"
          disabled={busy}
          onClick={() => action("staffJoin")}
        >
          Accept and start consultation
        </button>
      )}
      {active && (
        <form onSubmit={send} className="line">
          <input
            aria-label="Reply"
            maxLength={1500}
            disabled={busy}
            placeholder="Write a reply…"
            value={body}
            onChange={(e) => {setBody(e.target.value);signal(e.target.value);}}
          />
          <button disabled={!body.trim() || busy} className="gold">
            <FiSend />
            Send
          </button>
        </form>
      )}
      {room && !room.queued && !active && (
        <p>
          {room.paused
            ? "Free minutes finished · chat paused until the customer resumes"
            : room.recharging
              ? "Customer is recharging"
              : "Consultation ended"}
        </p>
      )}
    </article>
  );
}
export default function Inbox({ call, admin, feed, mobile=false, initialChat=null, focus = "", onStatus }) {
  const [localProfiles, setProfiles] = useState([]),
    [selected, setSelected] = useState(focus),
    [localList, setList] = useState(null),
    [current, setCurrent] = useState(initialChat),
    [history, setHistory] = useState(false),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  const [filter,filterBy]=useState("All");
  const profiles=feed ? feed.profiles||[] : localProfiles;
  const list=feed ? feed.rows : localList;
  const problem=feed ? feed.problem : error;
  const shared=!!feed;
  const [revision, refresh] = useState(0);
  const version = useRef(0);
  const {binding} = useRoomSignals("inbox", !busy && !shared, () => refresh(n=>n+1));
  const update = useCallback((id,status,message) => {
    version.current++;
    const change = c => mergeStatus(c,id,status,message);
    setList(rows=>rows?.map(change) ?? null);
    setCurrent(c=>c?.id === id && status === "ENDED" ? null : change(c));
    onStatus?.(id,status,...(message?[message]:[]));
  },[onStatus]);
  const now = useClock(!!list?.some(c=>c.status==="QUEUED"||c.incoming));
  useEffect(()=>{
    if (shared && !list && problem) setCurrent(null);
    if (!history && list) setCurrent(c=>c && (list.some(x=>x.id===c.id && x.status==="ENDED") || (mobile && !list.some(x=>x.id===c.id))) ? null : c);
  },[shared,list,history,problem,mobile]);
  const profile = profiles.find((p) => p.id === Number(selected));
  useEffect(() => {
    let stop = false,
      timer;
    if (busy || shared) return;
    async function poll() {
      try {
        const { profiles } = await call("staffProfiles");
        if (stop) return;
        setProfiles(profiles);
        if (!admin && !selected && profiles.length) {
          setSelected(String(profiles[0].id));
          return;
        }
        const before = version.current;
        const { chats } = await call(
          "staffList",
          {...(!admin && selected ? { astrologerId: Number(selected) } : {}), ...(mobile ? {openOnly:!history} : {})},
          binding.current,
        );
        if (!stop && before === version.current) {
          setList(chats);

          setError("");
        }
      } catch (e) {
        if (!stop) {
          setError(temporary(e)?"Connection interrupted. Retrying automatically…":e.message);
          if(!temporary(e)){setList(null);setCurrent(null);}
        }
      }
      if (!stop) timer = setTimeout(poll, 7000);
    }
    poll();
    return () => {
      stop = true;
      clearTimeout(timer);
    };
  }, [call, selected, admin, busy, shared, revision, binding, mobile, history]);
  async function toggle() {
    setBusy(true);
    try {
      const result = await call("staffAvailability", {
        astrologerId: profile.id,
        online: !profile.online,
      });
      setProfiles((items) =>
        items.map((p) =>
          p.id === profile.id ? { ...p, online: result.online } : p,
        ),
      );
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }
  const ranked=profiles.map(p=>({...p,q:0,m:0,first:Infinity,oldest:Infinity}));
  const byId=new Map(ranked.map(p=>[p.id,p]));
  for(const c of list||[]){
    const p=byId.get(c.canonical||c.astrologerId);
    if(!p)continue;
    if(c.status==="QUEUED"){p.q++;p.oldest=Math.min(p.oldest,c.started)}
    else if(c.incoming)p.m++;
    else continue;
    p.first=Math.min(p.first,c.recent||c.started);
  }
  ranked.sort((a,b)=>Number(b.q>0)-Number(a.q>0)||a.first-b.first||a.name.localeCompare(b.name));
  const scoped = list?.filter(c=>(!selected||!admin||Number(selected)===(c.canonical||c.astrologerId))&&(c.status==="ENDED")===history);
  const chats = scoped?.filter(c=>history || filter==="All" || replyState(c)===filter);
  const counts = scoped?.reduce((totals,c)=>{
    const state=replyState(c);
    totals[state]=(totals[state]||0)+1;
    return totals;
  },{});
  return (
    <>
      <div className="line intro">
        <div>
          <small>{mobile && admin ? "AD team · " : ""}Website · Android · iOS</small>
          <h1>{profile?.name || "Consultation inbox"}</h1>
        </div>
        {profile && !admin && (
          <button
            className={profile.online ? "on" : "gold"}
            disabled={busy}
            onClick={toggle}
          >
            <FiPower />
            {profile.online ? "Online · Go offline" : "Offline · Go online"}
          </button>
        )}
      </div>
      {!admin && (
        <p>
          Going offline stops new requests. Finish any open chats before signing
          out.
        </p>
      )}
      {!mobile && !admin && <WhatsAppAlerts call={call} partner/>}
      {problem && <div className="sync-note" role="status">{problem}
        <button onClick={()=>shared?feed.retry():refresh(n=>n+1)}>Retry</button></div>}
      <div className={"inbox " + (current ? "opened" : "")}>
        <aside className="desk-card">
          {(admin || profiles.length > 1) && (
            <select
              aria-label="Astrologer"
              value={selected}
              onChange={(e) => {
                filterBy("All");
                setList(null);
                setCurrent(null);
                setSelected(e.target.value);
              }}
            >
              {admin && <option value="">All {mobile?"AD ":""}astrologers</option>}
              {ranked.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}{admin&&p.ad?" · AD":""}{p.q?" · "+p.q+" waiting · longest "+elapsed(now-p.oldest):""}{p.m?" · "+p.m+" to reply":""}
                </option>
              ))}
            </select>
          )}
          <nav>
            {["Open", "History"].map((t, i) => (
              <button
                key={t}
                aria-pressed={history === !!i}
                onClick={() => {
                  filterBy("All");
                  if(mobile && history!==!!i)setList(null);
                  setHistory(!!i);
                  setCurrent(null);
                }}
              >
                {t}
              </button>
            ))}
          </nav>
          {!history && list && <div className="reply-filters" role="group" aria-label="Filter conversations">
            {["All","Needs reply","Replied","Waiting","No messages"].map(label=>
              <button key={label} aria-pressed={filter===label} onClick={()=>filterBy(label)}>
                {label} <b>{label==="All"?scoped.length:counts[label]||0}</b>
              </button>)}
          </div>}
          {!list && !problem && <p>Checking inbox…</p>}
          {chats?.length === 0 && (
            <p>{history ? "No previous chats." : filter==="All"?"No open consultations.":"No chats in this filter."}</p>
          )}
          {chats?.map((c) => (
            <button
              className="conversation"
              data-state={replyState(c)}
              key={c.id}
              aria-pressed={current?.id === c.id}
              onClick={() => setCurrent(c)}
            >
              <b>
                {c.customer} · #{c.id}
              </b>
              <span className="reply-state" data-state={replyState(c)}>
                {replyState(c)}{c.status==="QUEUED" ? " "+elapsed(now-c.started) : c.incoming && c.recent ? " · "+elapsed(now-c.recent) : ""}
              </span>
              <p>
                {c.name}{c.channel && " · "+c.channel} · {c.recent ? (c.incoming?"Customer":"Advisor")+" · " : ""}{new Date(c.recent||c.started).toLocaleString("en-IN",{day:"numeric",month:"short",hour:"numeric",minute:"2-digit"})}
              </p>
            </button>
          ))}
        </aside>
        {current ? (
          <Room
            key={current.id}
            mobile={mobile}
            chat={current}
            history={history}
            onStatus={update}
            call={call}
            back={() => setCurrent(null)}
          />
        ) : (
          <div className="desk-card empty">
            <FiMessageCircle size={37} />
            <h2>Select a consultation</h2>
            <p>Messages from all three channels appear here.</p>
          </div>
        )}
      </div>
    </>
  );
}
