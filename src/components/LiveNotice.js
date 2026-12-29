"use client";
import {useEffect,useState} from "react";

// A restored browser history entry must get fresh session state before it can display text.
export function useRoomLifetime() {
  useEffect(()=>{
    const hide = event => { if(event.persisted) document.documentElement.style.visibility="hidden"; };
    const restore = event => { if(event.persisted) window.location.reload(); };
    window.addEventListener("pagehide",hide);
    window.addEventListener("pageshow",restore);
    return ()=>{
      window.removeEventListener("pagehide",hide);
      window.removeEventListener("pageshow",restore);
    };
  },[]);
}

export default function LiveNotice({roomId,ended}) {
  const [visible,setVisible]=useState(null);
  useEffect(()=>{
    if(ended || !roomId)return;
    const key='vm:privacy:'+roomId;
    const now=Date.now();
    let until=now+6000;
    try {
      const previous=sessionStorage.getItem(key);
      if(previous!==null)until=Number(previous);
      else sessionStorage.setItem(key,String(until));
    } catch { /* Private browsing can disable storage. */ }
    if(until<=now)return;
    setVisible(roomId);
    const timer=setTimeout(()=>setVisible(null),Math.min(6000,until-now));
    return ()=>clearTimeout(timer);
  },[roomId,ended]);
  if(ended || !roomId || visible!==roomId)return null;
  return <div role="status" className="shrink-0 bg-[#ffed99] px-5 py-2 text-center text-xs leading-5 font-semibold text-[#352908]">
    After the chat ends, messages disappear when you leave or refresh.
  </div>;
}
