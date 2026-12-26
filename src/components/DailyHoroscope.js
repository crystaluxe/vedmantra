"use client";

import { useEffect, useState } from "react";
import SiteDialog from "@/components/SiteDialog";
import { HOROSCOPE_SIGNS, indiaDate, validHoroscopeSign } from "@/lib/daily-horoscope";

export default function DailyHoroscope() {
  const [sign, setSign] = useState("aries");
  const [date, setDate] = useState("");
  const [reading, setReading] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [retry, setRetry] = useState(0);
  const [open, setOpen] = useState(false);
  const selected = HOROSCOPE_SIGNS.find(([id]) => id === sign);

  useEffect(() => {
    try {
      const saved = localStorage.getItem("vedmantra-horoscope-sign");
      if (validHoroscopeSign(saved)) setSign(saved);
    } catch { /* Browsing remains available when storage is disabled. */ }
    setDate(indiaDate());
    const timer = setInterval(() => setDate(indiaDate()), 60000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    if (!date || !open) return;
    const controller = new AbortController();
    setLoading(true);
    setError("");
    setReading(null);
    fetch(`/api/horoscope/daily?sign=${sign}`, { signal: controller.signal, cache: "no-store" })
      .then(async response => {
        const data = await response.json();
        if (!response.ok || !data.success) throw new Error(data.error || "Unable to load today's reading.");
        if (!controller.signal.aborted) setReading(data);
      })
      .catch(err => { if (!controller.signal.aborted) setError(err.message); })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [sign, date, retry, open]);

  function chooseSign(id) {
    setOpen(true);
    setLoading(true);
    setReading(null);
    setError("");
    setSign(id);
    try { localStorage.setItem("vedmantra-horoscope-sign", id); } catch { /* Optional preference only. */ }
  }

  return (
    <section id="daily-horoscope" aria-labelledby="horoscope-title" className="border-y border-[#ebe4ce] bg-[#FFFCF8] px-5 py-12 sm:py-16 lg:px-8">
      <div className="mx-auto max-w-7xl">
        <div className="flex flex-wrap items-end justify-between gap-4"><div><p className="text-[10px] font-semibold uppercase tracking-[.24em] text-[#935601]">A little perspective, every day</p><h2 id="horoscope-title" className="mt-3 font-display text-3xl font-semibold tracking-tight text-[#281e0d] md:text-4xl">Your daily horoscope</h2><p className="mt-3 text-sm leading-7 text-[#6c604d]">Choose your sun sign for today’s reading.</p></div><span className="rounded-full border border-[#ebe4ce] bg-white px-4 py-2 text-xs text-[#6c604d]">{date ? new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Kolkata" }).format(new Date(`${date}T12:00:00+05:30`)) : "Daily readings"}</span></div>
        <div className="mt-8">
          <div role="group" aria-label="Choose your zodiac sign" className="grid grid-cols-3 gap-3 sm:grid-cols-4 lg:grid-cols-6">
            {HOROSCOPE_SIGNS.map(([id, name, symbol]) => <button key={id} type="button" aria-haspopup="dialog" aria-pressed={sign === id} onClick={() => chooseSign(id)} className={`min-h-24 rounded-2xl border p-3 text-center transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#482f07] ${sign === id ? "border-[#482f07] bg-[#ffdb32] text-[#251b09]! text-white shadow-sm" : "border-[#ebe4ce] bg-white text-[#482f07] hover:border-[#BA8C9B] hover:bg-[#fff7d1]"}`}><span aria-hidden="true" className="block text-2xl">{symbol}{"\uFE0E"}</span><span className="mt-2 block text-xs font-medium">{name}</span><span className="mt-2 block text-[10px] opacity-70">Read horoscope →</span></button>)}
          </div>
          {open && <SiteDialog title={`${selected[1]} daily horoscope`} onDismiss={() => setOpen(false)}>
            <span aria-hidden="true" className="text-4xl text-[#482f07]">{selected[2]}{"\uFE0E"}</span>
            <p className="mt-3 text-[10px] font-semibold uppercase tracking-[.15em] text-[#935601]">{date ? new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Kolkata" }).format(new Date(`${date}T12:00:00+05:30`)) : "Today’s reading"}</p>
            <div aria-busy={loading} className="mt-5 text-left" aria-live="polite" aria-atomic="true">
              {loading ? <p role="status" className="text-sm leading-8 text-[#6c604d]">Finding today’s perspective for {selected[1]}…</p> : error ? <div><p className="text-sm leading-7 text-[#6c604d]">{error}</p><button type="button" onClick={() => setRetry(value => value + 1)} className="mt-4 rounded-full border border-[#DFC7D0] bg-white px-5 py-3 text-xs font-semibold text-[#482f07] hover:bg-[#fff7d1]">Try again</button></div> : <p className="text-sm leading-8 text-[#6E5960]">{reading?.reading}</p>}
            </div>
            <div className="mt-6 border-t border-[#ebe4ce] pt-5"><p className="text-[10px] leading-5 text-[#796a51]">General sun-sign guidance. For a personal reading, share your birth details with an astrologer.</p><a href="#astrologers" onClick={() => setOpen(false)} className="mt-4 block rounded-full bg-[#ffdb32] text-[#251b09]! px-5 py-3 text-xs font-semibold text-white hover:bg-[#ffcd16]">Get personal guidance →</a><button type="button" onClick={() => setOpen(false)} className="mt-2 rounded-full px-5 py-3 text-xs font-medium text-[#6c604d]">Choose another sign</button></div>
          </SiteDialog>}
        </div>
      </div>
    </section>
  );
}
