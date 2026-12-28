"use client";
import {useEffect,useRef,useState,useEffectEvent} from "react";

export default function useRoomSignals(id, enabled, refresh) {
  const channel = useRef(null);
  const binding = useRef(null);
  const [typing,setTyping] = useState(false);
  const update = useEffectEvent(refresh);
  useEffect(()=>{
    if (!id || !enabled) return;
    let closed = false, timer, socket;
    import("socket.io-client").then(({io})=>{
      if (closed) return;
      socket = io({path:"/vm-signals",transports:["websocket"],forceNew:true,reconnectionAttempts:3});
      channel.current = socket;
      socket.on("challenge",key=>{binding.current=key;update();});
      socket.on("refresh",()=>{clearTimeout(timer);setTyping(false);update();});
      socket.on("typing",()=>{
        setTyping(true);
        clearTimeout(timer);
        timer=setTimeout(()=>setTyping(false),2400);
      });
      socket.on("disconnect",()=>{binding.current=null;setTyping(false);});
    }).catch(()=>{}); // Regular authenticated polling is always available.
    return ()=>{
      closed=true;
      clearTimeout(timer);
      socket?.disconnect();
      binding.current=null;
      channel.current=null;
    };
  },[id,enabled]);
  const last = useRef(0);
  function signal(value){
    if (value.trim() && channel.current?.connected && Date.now()-last.current>1000) {
      last.current=Date.now();
      channel.current.volatile.emit("typing");
    }
  }
  return {binding,signal,typing:enabled && typing};
}
