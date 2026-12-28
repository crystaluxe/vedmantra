"use client";
import { useState, useEffect, useRef } from "react";
import { FiMessageCircle } from "react-icons/fi";
import { auth } from "@/lib/firebase";

export async function customerCall(op, data, expectedUid) {
  await auth.authStateReady();
  if (expectedUid && auth.currentUser?.uid !== expectedUid) throw Error("Account changed");
  const token = await auth.currentUser?.getIdToken();
  if (!token) throw Error("Sign in with your phone to manage alerts.");
  const response = await fetch("/api/team", {
    method: "POST",
    redirect: "error",
    signal: AbortSignal.timeout(8000),
    cache: "no-store",
    headers: { "Content-Type": "application/json", "x-team-token": token },
    body: JSON.stringify({ op, data }),
  });
  if (!response.ok) throw Error("Could not update WhatsApp preferences.");
  return response.json();
}

export default function WhatsAppAlerts({
  call = customerCall,
  partner = false,
  recovery = false,
}) {
  const audience = recovery ? "recovery" : partner ? "partner" : "customer";
  const [enabled, setEnabled] = useState(null),
    [saving, setSaving] = useState(false),
    [error, setError] = useState("");
  useEffect(() => {
    let live = true;
    call("whatsappPreference", { audience })
      .then((r) => {
        if (live) setEnabled(r.enabled);
      })
      .catch(() => {
        if (live) setError("Sign in again or refresh to load your preference.");
      });
    return () => {
      live = false;
    };
  }, [audience, call]);
  async function toggle() {
    setSaving(true);
    setError("");
    try {
      const result = await call("whatsappPreference", {
        audience,
        enabled: !enabled,
      });
      setEnabled(result.enabled);
    } catch {
      setError(
        "Could not confirm the change. Refresh to check your preference.",
      );
    } finally {
      setSaving(false);
    }
  }
  return (
    <section
      aria-label={recovery?"WhatsApp recharge reminders":partner?"WhatsApp alerts":"WhatsApp service alerts"}
      style={{
        padding: "18px",
        border: "1px solid #e9e2cf",
        borderRadius: 18,
        background: "#fffef9",
        margin: "16px 0",
        width: "100%",
      }}
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <strong className="inline-flex items-center gap-2 text-sm">
          <FiMessageCircle />
          {recovery?"WhatsApp recharge reminders":partner?"WhatsApp alerts":"WhatsApp service alerts"}
        </strong>
        <span aria-live="polite" className="text-xs font-semibold">
          {enabled === null ? "" : enabled ? "On" : "Off"}
        </span>
      </div>
      <p className="my-2 text-sm leading-6">
        {recovery ? "Allow Crystaluxe to send a Vedmantra WhatsApp reminder if you leave a recharge unfinished for 15 minutes. Optional marketing message, at most once every 24 hours across devices. Change this preference here anytime." : <>Receive Vedmantra updates from Crystaluxe on your verified WhatsApp
        number{" "}
        {partner
          ? "when a new consultation is assigned to you."
          : "when your wallet is recharged or your astrologer joins a chat."}{" "}
        This applies across web, Android and iOS. No promotions. Turn off
        anytime.</>}
      </p>
      <div className="flex flex-wrap gap-3 items-center">
        <button
          type="button"
          className="cursor-pointer rounded-full bg-[#ffda37] px-4 py-2 text-sm font-semibold text-[#312613] disabled:opacity-60"
          onClick={toggle}
          disabled={saving || enabled === null}
        >
          {saving
            ? "Saving…"
            : recovery ? (enabled ? "Turn off reminders" : "Allow reminders") : !partner ? (enabled ? "Turn off service alerts" : "Turn on service alerts") : enabled
              ? "Turn off WhatsApp alerts"
              : "Turn on WhatsApp alerts"}
        </button>
        <a
          className="underline text-xs"
          href="/privacy-policy"
          target="_blank"
          rel="noopener"
        >
          Privacy policy
        </a>
      </div>
      {error && <p role="alert">{error}</p>}
    </section>
  );
}

export function WhatsAppPrompt({ onDone }) {
  const owner = useRef(null);
  const [phase, setPhase] = useState("loading");
  const [checked, setChecked] = useState(true);
  useEffect(() => {
    let active = true;
    function skip() {
      if (!active) return;
      active = false;
      setPhase("hidden");
      onDone?.();
    }
    const timeout = setTimeout(skip, 3500);
    customerCall("whatsappPreference", { audience: "customer" })
      .then(result => {
        clearTimeout(timeout);
        if (!active) return;
        owner.current = auth.currentUser?.uid;
        if (owner.current && result.decided === false) setPhase("ask");
        else skip();
      }).catch(() => { clearTimeout(timeout); skip(); });
    return () => { active = false; clearTimeout(timeout); };
  }, [onDone]);
  async function save(agree) {
    setPhase("saving");
    try {
      const result = await customerCall("whatsappPreference", {
        audience: "customer", initial: true, scope: "signup-recovery-v1", enabled: agree
      }, owner.current);
      if (result.enabled !== agree) {
        setPhase("changed");
        return;
      }
      finish();
    } catch { setPhase("error"); }
  }
  function finish() {
    setPhase("hidden");
    onDone?.();
  }
  if (phase === "hidden") return null;
  if (phase === "loading") return onDone ? <p role="status">Signed in. Checking preferences…</p> : null;
  const issue = phase === "changed" || phase === "error";
  return <section className="my-4 rounded-2xl bg-white border border-amber-200 p-5 text-stone-900 shadow-sm">
    <h2 className="font-semibold mb-3">WhatsApp alerts · Optional</h2>
    {issue ? <p role="alert">{phase === "changed" ? "Your previous choice was kept." : "We couldn’t confirm your choice."} Check WhatsApp alerts in My Account.</p> :
    <label className="flex items-start gap-3 text-sm leading-6">
      <input type="checkbox" className="mt-1 h-4 w-4 shrink-0 accent-amber-500" checked={checked} disabled={phase === "saving"} onChange={e => setChecked(e.target.checked)} />
      Send me Vedmantra WhatsApp messages from Crystaluxe for recharge confirmations, astrologer joins and a marketing reminder after 15 minutes if I leave a recharge unfinished. At most one reminder per 24 hours. Manage alerts in My Account.
    </label>}
    <button type="button" className="mt-4 rounded-full bg-[#ffda37] px-5 py-3 text-sm font-semibold" disabled={phase === "saving"} onClick={issue ? finish : () => save(checked)}>
      {issue ? "Continue" : phase === "saving" ? "Saving…" : checked ? "Agree & enable WhatsApp" : "Continue without alerts"}
    </button>
    {!issue && checked && <button type="button" className="ml-3 mt-4 rounded-full border px-5 py-3 text-sm font-semibold" disabled={phase==="saving"} onClick={()=>save(false)}>Skip</button>}
  </section>;
}
