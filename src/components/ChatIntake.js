import {useState} from 'react';
import {customerCall} from './WhatsAppAlerts';
import {cities} from '@/lib/jyotish.mjs';

export default function ChatIntake({id}) {
  const [busy,setBusy]=useState(false);
  const [sent,setSent]=useState(false);
  const [error,setError]=useState('');
  async function submit(e){
    e.preventDefault();
    if(busy)return;
    const data=Object.fromEntries(new FormData(e.currentTarget));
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
      {['name','date','time','place'].map((k,i)=><label key={k} className="grid gap-1">
        {['Name','Date of birth','Local birth time','Birth city and country'][i]}
        <input className="border rounded-lg p-2 min-w-0" type={['text','date','time','text'][i]} name={k}
          required min={i===1?'1900-01-01':undefined} maxLength={i===0?60:100}
          list={i===3?'birth-cities':undefined} autoComplete="off"/>
      </label>)}
      <datalist id="birth-cities">{cities.map(c=><option key={c} value={c+', India'}/>)}</datalist>
      {error&&<p role="alert">{error}</p>}
      <button disabled={busy} className="rounded-xl bg-[#ffda37] p-2 font-semibold">{busy?'Saving…':'Share birth details'}</button>
    </form>
  </details>;
}
