"use client";
import { createContext, useContext, useEffect, useState } from "react";
import HomeHero from "./HomeHero";
const Directory = createContext(null);
export function LiveAdvisors({ initial, children }) {
  const [snapshot, setSnapshot] = useState({ initial, items: initial });
  useEffect(() => {
    let stopped = false,
      pending = null,
      timer;
    async function update() {
      if (stopped || document.hidden || pending) return;
      clearTimeout(timer);
      pending = new AbortController();
      const timeout = setTimeout(() => pending.abort(), 10000);
      try {
        const response = await fetch("/api/astrologer", {
          cache: "no-store",
          signal: pending.signal,
        });
        if (!response.ok) return;
        const result = await response.json();
        if (!stopped && result.success && Array.isArray(result.astrologers)) {
          setSnapshot(prev => prev.initial === initial && JSON.stringify(prev.items) === JSON.stringify(result.astrologers) ? prev : { initial, items: result.astrologers });
        }
      } catch {
        // Retain the last working directory during a transient outage.
      } finally {
        clearTimeout(timeout);
        pending = null;
        if (!stopped) timer = setTimeout(update, 15000);
      }
    }
    timer = setTimeout(update, 15000);
    document.addEventListener("visibilitychange", update);
    window.addEventListener("focus", update);
    return () => {
      stopped = true;
      clearTimeout(timer);
      pending?.abort();
      document.removeEventListener("visibilitychange", update);
      window.removeEventListener("focus", update);
    };
  }, [initial]);
  return (
    <Directory.Provider
      value={snapshot.initial === initial ? snapshot.items : initial}
    >
      {children}
    </Directory.Provider>
  );
}
export function useAdvisors() {
  return useContext(Directory);
}
export function LiveHero() {
  const profiles = useAdvisors();
  return <HomeHero astrologers={profiles} />;
}
