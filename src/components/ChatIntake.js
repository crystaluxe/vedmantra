import {useState} from 'react';
import {customerCall} from './WhatsAppAlerts';
import {BirthCity,BirthDigits} from './BirthFields';

export default function ChatIntake({id}) {
  const [busy,setBusy]=useState(false);
  const [sent,setSent]=useState(false);
  const [error,setError]=useState('');
  async function submit(e){
    e.preventDefault();
    if(busy)return;
    const data=Object.fromEntries(new FormData(e.currentTarget));
    data.date=data.date.split('/').reverse().join('-');
    const stamp=Date.parse(data.date+'T'+data.time+':00Z');
    if(!Number.isFinite(stamp)||new Date(stamp).toISOString().slice(0,10)!==data.date||data.date<'1900-01-01'||stamp>Date.now()+19800000){
      setError('Check your birth date and time. Use DD/MM/YYYY and 24-hour time.');return;
    }
    setBusy(true);
    setError('');
    try {
      const result=await customerCall('intake',{id,...data});
      if(!result.submitted)throw Error();
      setSent(true);
    } catch {
      setError('Unable to save. Check your birth details and that the consultation is still open.');
    } finally {setBusy(false)}
  }
  if(sent)return <p role="status" className="text-sm text-center">Birth details shared with your consultation team.</p>;
  return <details className="rounded-2xl bg-white p-3 text-sm text-[#412e14]">
    <summary className="cursor-pointer font-semibold">Share birth details for your Kundli (optional)</summary>
    <form onSubmit={submit} className="grid gap-2 mt-2">
      <p>Your consultation team can use these details to prepare your chart.</p>
      <label className="grid gap-1">Name<input className="rounded-xl border p-3 bg-[#fffcf4]" name="name" required maxLength={60} autoComplete="name"/></label>
      <div className="grid grid-cols-[1.3fr_1fr] gap-2"><BirthDigits date/><BirthDigits/></div>
      <BirthCity/>
      {error&&<p role="alert">{error}</p>}
      <button disabled={busy} className="rounded-xl bg-[#ffda37] p-2 font-semibold">{busy?'Saving…':'Share birth details'}</button>
    </form>
  </details>;
}
