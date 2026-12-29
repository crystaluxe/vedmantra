import {useEffect, useState} from 'react';

export function elapsed(ms) {
  if (!Number.isFinite(ms)) return '—';
  const seconds = Math.max(0, Math.floor(ms / 1000));
  return Math.floor(seconds / 60) + 'm ' + String(seconds % 60).padStart(2, '0') + 's';
}

export function useClock(enabled) {
  const [now, tick] = useState(Date.now);
  useEffect(() => {
    if (!enabled) return;
    tick(Date.now());
    const timer = setInterval(() => tick(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [enabled]);
  return now;
}

export function QueueClock({started}) {
  const now = useClock(true);
  return <span className="queue-clock">Waiting {elapsed(now - started)}</span>;
}
