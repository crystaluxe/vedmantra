"use client";

import {useEffect,useState} from "react";
import {usePathname} from "next/navigation";
import {onAuthStateChanged,signOut} from "firebase/auth";
import {auth} from "@/lib/firebase";
import {restoreCustomer} from "@/lib/restore-customer.mjs";

export default function CustomerSession({children}) {
  const path=usePathname();
  const desk=/^\/(admin|partner)(\/|$)/.test(path);
  const gated=/^\/(login|profile|wallet|chat)(\/|$)/.test(path);
  const [status,setStatus]=useState("checking");
  useEffect(()=>{
    if(desk)return;
    let alive=true,stop;
    async function start(){
      try {
        await auth.authStateReady();
        const account=auth.currentUser;
        const restored=await restoreCustomer(account,localStorage,fetch,()=>alive&&auth.currentUser===account);
        if(!alive)return;
        if(auth.currentUser!==account){window.location.reload();return;}
        if(restored==="invalid") await signOut(auth);
        if(!alive)return;
        const initial=auth.currentUser?.uid;
        stop=onAuthStateChanged(auth,user=>{
          if(!alive)return;
          // OTP completion on the login page handles its own signup and redirect.
          if(user?.uid!==initial && window.location.pathname!=="/login"){
            if(!user){localStorage.removeItem("astro-user");localStorage.removeItem("vm-customer-session");}
            window.location.reload();
          }
        });
        setStatus("ready");
        window.dispatchEvent(new Event('vm-customer-ready'));
      } catch {
        if(alive)setStatus("retry");
      }
    }
    start();
    return ()=>{alive=false;stop?.()};
  },[desk]);
  if(!gated||status==="ready")return children;
  return <main className="p-8 text-center">{status==="checking"?"Checking your session…":
    <button onClick={()=>window.location.reload()}>Unable to restore your session. Try again</button>}</main>;
}
