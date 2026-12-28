"use client";
import {useState,useEffect,useRef} from "react";
import {usePathname} from "next/navigation";
import {refreshAdRegion,adsChoice,chooseAds,eligible,metaEvent} from "../lib/meta";

export default function AdChoice(){
  const path=usePathname();
  const [choice,setChoice]=useState(undefined);
  const last=useRef(null);
  useEffect(()=>{
    function update(){
      const current=adsChoice();
      setChoice(current);
      if(current==="on"&&eligible(window.location.href)){
        window.fbq?.("consent","grant");
        if(last.current!==path)metaEvent("PageView");
        last.current=path;
      }else{
        last.current=null;
        window.fbq?.("consent","revoke");
      }
    }
    let active=true;
    async function resolve(){
      if(["/","/login","/wallet","/crystaluxe","/privacy-policy"].includes(path)){
        await refreshAdRegion();
      }
      if(active)update();
    }
    function restored(event){if(event.persisted)resolve();}
    resolve();
    window.addEventListener("pageshow",restored);
    window.addEventListener("storage",update);
    window.addEventListener("vm-ads",update);
    return ()=>{
      active=false;
      window.removeEventListener("pageshow",restored);
      window.removeEventListener("storage",update);
      window.removeEventListener("vm-ads",update);
    };
  },[path]);
  if(choice===undefined)return null;
  const settings=path==="/privacy-policy";
  if(!settings && (choice!==null||!["/","/login","/crystaluxe"].includes(path)))return null;
  return <aside aria-label="Advertising settings" className={settings?"my-4":"fixed bottom-5 left-4 right-4 z-50 max-w-md rounded-2xl border border-amber-200 bg-white p-5 text-stone-900 shadow-xl"}>
    <strong>Optional Meta ad measurement</strong>
    {!settings && <p className="my-2 text-sm">Allow Meta Pixel to use cookies, page visits, signups, checkout and recharge amounts to measure and improve our ads. You can change this in our <a className="underline" href="/privacy-policy">privacy policy</a>.</p>}
    {settings && <p aria-live="polite">Ad measurement is {choice==="on"?"on":"off"} on this browser.</p>}
    <div className="flex gap-3 mt-3">
      <button className="rounded-full border px-4 py-2" onClick={()=>chooseAds(false)}>{settings?"Turn off":"Decline"}</button>
      <button className="rounded-full bg-amber-300 text-stone-900 px-4 py-2" disabled={!!window.navigator.globalPrivacyControl} onClick={()=>chooseAds(true)}>Allow</button>
    </div>
  </aside>;
}
