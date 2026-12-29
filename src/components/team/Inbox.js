import useRoomSignals from "../useRoomSignals";
import BirthChart from "./BirthChart";
import ChartMessage from "../ChartMessage";
import WhatsAppAlerts from "../WhatsAppAlerts";
import { useState, useEffect, useRef, useCallback } from "react";
import { FiMessageCircle, FiSend, FiPower } from "react-icons/fi";

import {QueueClock, elapsed, useClock} from "./QueueClock";

function Room({ call, chat, back, onStatus, history }) {
  const [room, setRoom] = useState(null),
    [body, setBody] = useState(""),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [ending, setEnding] = useState(false);
  const seq = useRef(0),
    retry = useRef(null),
    log = useRef(null),
    follow = useRef(true),
    locked = useRef(false);
  const {binding,typing,signal} = useRoomSignals(chat.id, !room?.ended && !error, () => action("staffRead"));
  const action = useCallback(
    async (op, extra = {}, chartReply = false) => {
      const writing = op !== "staffRead";
      if (locked.current) return;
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
        if (!history && chat.status === "QUEUED" && !result.queued)
          onStatus(chat.id, "ACTIVE");
        setRoom(result);
        if (writing) setError("");
        if (op === "staffSend") {
          follow.current=true;
          if (!chartReply) { setBody(""); retry.current = null; }
        }
      } catch (e) {
        if (seq.current === turn) {
          setError(e.message);
          if (!writing) setRoom(null);
        }
      } finally {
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
  const active = room && !room.queued && !room.ended && !room.recharging && !room.paused;
  return (
    <article className="desk-card room">
      <div className="line">
        <button disabled={busy} onClick={back}>
          ← Inbox
        </button>
        <b>{chat.customer}
          {room?.queued && <QueueClock started={room.started || chat.started}/>}
        </b>
        {room && !room.ended && (
          <button disabled={busy} onClick={() => setEnding(!ending)}>
            {ending ? "Cancel" : "End"}
          </button>
        )}
      </div>
      {ending && !room?.ended && (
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
      {room?.intake && !room.ended && <BirthChart
        key={JSON.stringify(room.intake)} intake={room.intake}
        active={active} busy={busy} messages={room.messages}
        send={data=>action("staffSend",data,true)} />}
      <div ref={log} onScroll={({currentTarget:t})=>{follow.current=t.scrollHeight-t.scrollTop-t.clientHeight<48}} className="thread" role="log">
        {room?.messages.map((m) => (
          <div key={m.id} className={m.role === "advisor" ? "mine" : ""}>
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
        {!room && !error && "Opening chat…"}
        {room && !room.messages.length && (
          <p>{room.ended ? "No retained messages." : "No messages yet."}</p>
        )}
      </div>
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
            ? "Free minutes finished · waiting for customer"
            : room.recharging
              ? "Customer is recharging"
              : "Consultation ended"}
        </p>
      )}
    </article>
  );
}
export default function Inbox({ call, admin, initialChat=null, focus = "", onStatus }) {
  const [profiles, setProfiles] = useState([]),
    [selected, setSelected] = useState(focus),
    [list, setList] = useState(null),
    [current, setCurrent] = useState(initialChat),
    [history, setHistory] = useState(false),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  const [revision, refresh] = useState(0);
  const version = useRef(0);
  const {binding} = useRoomSignals("inbox", !busy, () => refresh(n=>n+1));
  const update = useCallback((id,status) => {
    version.current++;
    const change = c => c?.id === id ? {...c,status,incoming:false} : c;
    setList(rows=>rows?.map(change) ?? null);
    setCurrent(c=>c?.id === id && status === "ENDED" ? null : change(c));
    onStatus?.(id,status);
  },[onStatus]);
  const now = useClock(!!list?.some(c=>c.status==="QUEUED"));
  const profile = profiles.find((p) => p.id === Number(selected));
  useEffect(() => {
    let stop = false,
      timer;
    if (busy) return;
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
          !admin && selected ? { astrologerId: Number(selected) } : {},
          binding.current,
        );
        if (!stop && before === version.current) {
          setList(chats);
          if (!history) setCurrent(c=>c && chats.some(x=>x.id===c.id && x.status==="ENDED") ? null : c);
          setError("");
        }
      } catch (e) {
        if (!stop) {
          setError(e.message);
          setList(null);
          setCurrent(null);
        }
      }
      if (!stop) timer = setTimeout(poll, 7000);
    }
    poll();
    return () => {
      stop = true;
      clearTimeout(timer);
    };
  }, [call, selected, admin, busy, history, revision, binding]);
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
  const chats = list?.filter(c=>(!selected||!admin||Number(selected)===(c.canonical||c.astrologerId))&&(c.status==="ENDED")===history);
  return (
    <>
      <div className="line intro">
        <div>
          <small>Website · Android · iOS</small>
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
      {!admin && <WhatsAppAlerts call={call} partner/>}
      {error && <p role="alert">{error}</p>}
      <div className={"inbox " + (current ? "opened" : "")}>
        <aside className="desk-card">
          {(admin || profiles.length > 1) && (
            <select
              aria-label="Astrologer"
              value={selected}
              onChange={(e) => {
                setList(null);
                setCurrent(null);
                setSelected(e.target.value);
              }}
            >
              {admin && <option value="">All astrologers</option>}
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
                  setHistory(!!i);
                  setCurrent(null);
                }}
              >
                {t}
              </button>
            ))}
          </nav>
          {!list && !error && <p>Checking inbox…</p>}
          {chats?.length === 0 && (
            <p>{history ? "No previous chats." : "No open consultations."}</p>
          )}
          {chats?.map((c) => (
            <button
              className={"conversation"+(c.incoming||c.status==="QUEUED"?" urgent":"")}
              key={c.id}
              aria-pressed={current?.id === c.id}
              onClick={() => setCurrent(c)}
            >
              <b>
                {c.customer} · #{c.id}
              </b>
              <small>{c.status==="QUEUED" ? "Waiting "+elapsed(now-c.started) : c.incoming?"Reply needed":c.status.replace("_", " ")}</small>
              <p>
                {c.name} · {new Date(c.recent||c.started).toLocaleString("en-IN")}
              </p>
            </button>
          ))}
        </aside>
        {current ? (
          <Room
            key={current.id}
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
