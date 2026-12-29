"use client";
import WhatsAppAlerts from "@/components/WhatsAppAlerts";
import { useState, useEffect, useRef, useCallback } from "react";
import { initializeApp, getApps } from "firebase/app";
import {
  getAuth,
  RecaptchaVerifier,
  browserLocalPersistence,
  setPersistence,
  signInWithPhoneNumber,
  onAuthStateChanged,
  signOut,
} from "firebase/auth";
import { auth } from "@/lib/firebase";
import { SunSeal } from "../SolarArt";
import { FiLogOut, FiMessageCircle, FiUsers, FiSun } from "react-icons/fi";
import {Navigation,Live,useOperations} from './Operations'
import Access from "./Access";
import Insights from "./Insights";
import {QueueClock} from "./QueueClock";
import Inbox from "./Inbox";
import Roster from "./Roster";
import "./panel.css";

function Login({ client, admin }) {
  const verifier = useRef(null);
  const [confirmation, setConfirmation] = useState(null),
    [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  useEffect(() => () => verifier.current?.clear(), []);
  async function submit(e) {
    e.preventDefault();
    const value = new FormData(e.currentTarget).get("number");
    setBusy(true);
    setError("");
    try {
      if (confirmation) await confirmation.confirm(value);
      else {
        verifier.current ??= new RecaptchaVerifier(client, "team-proof", {
          size: "invisible",
        });
        setConfirmation(
          await signInWithPhoneNumber(client, "+91" + value, verifier.current),
        );
      }
    } catch (err) {
      if (!confirmation) {
        verifier.current?.clear();
        verifier.current = null;
      }
      setError(
        err.code === "auth/too-many-requests"
          ? "Too many attempts. Please try later."
          : confirmation
            ? "Check the code or request a new one."
            : "Could not send a code. Check your number and try again.",
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <form className="desk-card entry" onSubmit={submit}>
      <FiSun size={35} />
      <small>{admin ? "Administration" : "Astrologer portal"}</small>
      <h1>
        {confirmation
          ? "Check your phone"
          : admin
            ? "Team sign in"
            : "Welcome to Vedmantra"}
      </h1>
      <p>
        {confirmation
          ? "Enter the six-digit code sent by SMS."
          : admin
            ? "Use your own verified team mobile number."
            : "Sign in to answer consultations or apply to join our astrologers."}
      </p>
      <label>
        {confirmation ? "Verification code" : "Mobile number · +91"}
        <input
          key={String(!!confirmation)}
          name="number"
          inputMode="numeric"
          autoComplete={confirmation ? "one-time-code" : "tel-national"}
          required
          maxLength={confirmation ? 6 : 10}
          pattern={confirmation ? "[0-9]{6}" : "[6-9][0-9]{9}"}
          placeholder={confirmation ? "6 digits" : "10-digit number"}
        />
      </label>
      <div id="team-proof" />
      {error && <p role="alert">{error}</p>}
      <button className="gold" disabled={busy}>
        {busy
          ? "Please wait…"
          : confirmation
            ? "Verify and continue"
            : "Send code →"}
      </button>
      {confirmation ? (
        <button
          type="button"
          disabled={busy}
          onClick={() => {
            setConfirmation(null);
            setError("");
            verifier.current?.clear();
            verifier.current = null;
          }}
        >
          Start again
        </button>
      ) : (
        <p>
          Google processes your number for verification and abuse prevention.{" "}
          <a href="/privacy-policy">Privacy policy</a>
        </p>
      )}
    </form>
  );
}
function Workspace({ user, admin, delegated }) {
  const [session, setSession] = useState(null),
    [error, setError] = useState(""),
    [tab, setTab] = useState(admin ? "overview" : "chat"),
    [busy, setBusy] = useState(false);
  const call = useCallback(
    async (op, data, signalKey) => {
      const response = await fetch(delegated ? "/api/desk" : admin ? "/admin/api/team" : "/api/team", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-team-token": await user.getIdToken(),
          ...(signalKey ? {"x-vm-signal":signalKey} : {}),
        },
        body: JSON.stringify({ op, data }),
      });
      const result = await response.json().catch(() => null);
      if (!response.ok || !result)
        throw Error(result?.error || "Unable to connect. Please retry.");
      return result;
    },
    [admin, user, delegated],
  );
  const reload = useCallback(() => {
    call("panelSession")
      .then((result) => {
        setError("");
        setSession(result);
      })
      .catch((e) => setError(e.message));
  }, [call]);
  useEffect(() => {
    reload();
  }, [reload]);
  const [report,setReport]=useState({});
  const limited=session?.permission==="limited";
  const canManage=["admin","owner"].includes(session?.permission);
  const [focus,setFocus]=useState(""),[conversation,open]=useState(null),[revision,bump]=useState(0);
  const navigate=(target,filters={})=>{open(null);setFocus("");setReport(filters);setTab(target);bump(x=>x+1)};
  const ops=useOperations(call,admin&&!limited&&session?.role==="admin")
  const onStatus=useCallback((id,status)=>{
    ops.update(id,status);
    if(status==="ENDED")open(c=>c?.id===id?null:c);
  },[ops.update]);
  const waiting=ops.chats?.filter(x=>x.status==="QUEUED"||x.incoming)
  async function apply(e) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const form = new FormData(e.currentTarget);
      const fields = Object.fromEntries(form);
      if (!session.partnerDecided) fields.whatsapp = form.has("whatsapp");
      await call("partnerApply", fields);
      reload();
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }
  if (!session)
    return (
      <div className="desk-card entry">
        {error || "Checking access…"}
        {error && <button onClick={reload}>Retry</button>}
      </div>
    );
  if (admin && limited)return <Insights call={call} tab="overview" limited/>;
  if (admin && session.role !== "admin")
    return (
      <div className="desk-card entry">Dashboard access required. Ask an administrator to add your verified number.</div>
    );
  if (session.role === "customer")
    return (
      <form className="desk-card entry" onSubmit={apply}>
        <small>Verified · {user.phoneNumber}</small>
        {session.pending ? (
          <>
            <h1>Application received</h1>
            <WhatsAppAlerts partner call={call} />
            <p>
              Our team will review your profile. Once approved, sign in here and
              go online.
            </p>
            <button type="button" onClick={reload}>
              Check approval
            </button>
          </>
        ) : (
          <>
            <h1>Become an astrologer</h1>
            <p>Submit your profile for approval. You’ll start offline.</p>
            <label>
              Display name
              <input name="name" minLength={2} maxLength={65} required />
            </label>
            <label>
              Expertise and languages
              <input
                name="skills"
                placeholder="Vedic, Tarot · Hindi, English"
                minLength={2}
                maxLength={180}
                required
              />
            </label>
            <label>
              Qualifications or experience (optional)
              <input name="qualification" maxLength={200} />
            </label>
            {!session.partnerDecided && <label>
              <input style={{width:18,height:18}} type="checkbox" name="whatsapp" />
              Send me Vedmantra WhatsApp alerts from Crystaluxe for new consultations on my verified number. Optional. Turn off anytime in the partner inbox.
            </label>}
            <button className="gold" disabled={busy}>
              Submit profile
            </button>
          </>
        )}
        {error && <p role="alert">{error}</p>}
      </form>
    );
  return (
    <div className={admin?"ops-layout":undefined}>
      {admin&&<Navigation tab={tab} go={navigate} count={waiting?.length} canManage={canManage}/>}
      <div className={admin?"ops-body":undefined}>
      {admin&&["overview","chat"].includes(tab)&&<div className="vm-wait">
        {!waiting?<span role="status">Queue unavailable. Reconnecting…</span>:waiting.length===0?<span>No chats waiting</span>:Object.values(waiting.reduce((groups,c)=>{
          const id=c.canonical||c.astrologerId;
          const row=groups["a"+id]??={id,name:c.name,q:0,m:0};
          if(c.status==="QUEUED"){row.q++;row.oldest=Math.min(row.oldest??Infinity,c.started)}else row.m++;
          return groups;
        },{})).map(p=><button key={p.id} onClick={()=>{open(null);setFocus(String(p.id));setTab("chat")}}>
          {p.name} · {p.q} waiting · {p.m} to reply {p.q>0 && <QueueClock started={p.oldest}/>}
        </button>)}
      </div>}
      {tab==="live"?<Live {...ops} open={x=>{open(x);setFocus(String(x.canonical));setTab("chat")}}/>:tab==="access"&&canManage?<Access call={call}/>:["overview","customers","wallet","recovery","audit"].includes(tab)?<Insights key={tab+revision} call={call} tab={tab} navigate={navigate} initial={tab==="overview"?{}:report}/>:tab === "team" ? (
        <Roster call={call} />
      ) : (
        <Inbox onStatus={onStatus} initialChat={conversation} key={focus} focus={focus} call={call} admin={admin} />
      )}
    </div></div>
  );
}
export default function Panel({ admin, delegated=false }) {
  const [client, setClient] = useState(null),
    [user, setUser] = useState(undefined),
    [failed, setFailed] = useState(false);
  useEffect(() => {
    let stop,
      active = true;
    const name = admin ? "adminDesk" : "partnerDesk";
    const service = getAuth(
      getApps().find((a) => a.name === name) ||
        initializeApp(auth.app.options, name),
    );
    setPersistence(service, browserLocalPersistence)
      .then(() => {
        if (active) {
          setClient(service);
          stop = onAuthStateChanged(service, setUser);
        }
      })
      .catch(() => setFailed(true));
    return () => {
      active = false;
      stop?.();
    };
  }, [admin]);
  async function logout(){
    try {
      if(admin && !delegated){
        const result=await fetch("/admin/logout",{method:"POST",headers:{"x-desk-logout":"1"}});
        if(!result.ok)throw Error();
      }
    } catch {
      window.alert("The browser may remember the dashboard password. Clear site data on shared devices.");
    } finally {
      await signOut(client);
    }
  }
  return (
    <main className="vdesk">
      <header>
        <div>
          <SunSeal />
          Vedmantra <small>{admin ? "Admin" : "Partner"}</small>
        </div>
        {user && (
          <button onClick={logout}>
            <FiLogOut /> Sign out
          </button>
        )}
      </header>
      <section>
        {failed ? (
          "Allow site storage and reload to stay signed in."
        ) : user === undefined ? (
          "Connecting…"
        ) : user ? (
          <Workspace delegated={delegated} key={user.uid} user={user} admin={admin} />
        ) : (
          <Login client={client} admin={admin} />
        )}
      </section>
    </main>
  );
}
