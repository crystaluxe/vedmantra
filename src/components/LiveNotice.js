"use client";
import {useEffect} from "react";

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

export default function LiveNotice({ended,hasMessages}) {
  return <div role="status" className="shrink-0 bg-[#ffed99] border-t border-[#eac44b] px-5 py-2.5 text-center text-xs leading-5 font-semibold text-[#352908]">
    {ended ? hasMessages ? "Read your last messages here. Leaving or refreshing this page discards them." : "Session details only · Messages discarded"
      : "We don’t keep a chat history for this session. After it ends, messages disappear when you leave or refresh this page."}
  </div>;
}
