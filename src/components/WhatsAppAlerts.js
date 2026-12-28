"use client";
import { useState, useEffect } from "react";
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
