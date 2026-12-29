"use client";
import { chatRequest } from "@/lib/chat-request";
import { useSiteDialog } from "@/components/DialogProvider";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";

export default function StartChatButton({ astrologerId, rate }) {
  const { notify, confirm: confirmDialog } = useSiteDialog();
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  const returnPath = `/astrologer/${astrologerId}`;

  const [offer,setOffer]=useState(false);
  const key="vm:chat-intent";
  useEffect(()=>{
    let live=true;
    async function check(){
      let user;
      try{user=JSON.parse(localStorage.getItem("astro-user"));}catch{return}
      if(!user?.id)return;
      let free=false;
      try{
        const response=await fetch("/api/offer/status?userId="+encodeURIComponent(user.id),{cache:"no-store"});
        free=(await response.json()).freeOfferAvailable===true;
      }catch{return}
      if(!live)return;
      setOffer(free);
      if(Number(sessionStorage.getItem(key+returnPath))>Date.now()){
        sessionStorage.removeItem(key+returnPath);
        const ok=await confirmDialog(free?"Your first five minutes are free. The chat pauses before paid time begins.":"Active chat costs ₹"+rate+"/min. Waiting is free.",{title:"Join this astrologer’s queue?",confirmLabel:free?"Start free chat":"Join queue",cancelLabel:"Cancel"});
        if(ok&&live)startChat(free);
      }
    }
    check();
    return ()=>{live=false};
  },[astrologerId,rate]);
  const promptLogin = async () => {
    const proceed = await confirmDialog("Sign in with your mobile number to start your consultation. We will bring you right back to this astrologer.", { tone: "info", title: "A moment to connect", confirmLabel: "Sign in & continue", cancelLabel: "Keep exploring" });
    if (proceed) {sessionStorage.setItem(key+returnPath,String(Date.now()+600000));router.push(`/login?next=${encodeURIComponent(returnPath)}`);}
  };

  const startChat = async (freeOnly) => {
    try {
      setLoading(true);

      const userData = localStorage.getItem("astro-user");

      if (!userData) {
        await promptLogin();
        return;
      }

      let user;
      try {
        user = JSON.parse(userData);
      } catch {
        localStorage.removeItem("astro-user");
        await promptLogin();
        return;
      }

      if (!user?.id) {
        localStorage.removeItem("astro-user");
        await promptLogin();
        return;
      }

      const res = await chatRequest("/api/chat/start", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          astrologerId, rate, freeOnly,
          userId: user.id,
        }),
      });

      const data = await res.json();

      if (!data.success) {
        if(data.code==="OFFER_USED")setOffer(false);
        if (data.code === "INSUFFICIENT_BALANCE") {
          await notify(data.error);
          router.push("/wallet");
          return;
        }

        await notify(data.error || "Unable to start chat");
        return;
      }

      router.push(`/chat/${data.chatSessionId}`);
    } catch (error) {
      console.error("START_CHAT_BUTTON_ERROR", error);
      await notify("Something went wrong while starting chat.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
    <button
      onClick={()=>startChat(offer)}
      disabled={loading}
      className="w-full py-4 rounded-2xl bg-[#ffdb32] text-[#251b09]! text-white font-semibold shadow-xl hover:bg-[#ffcd16] disabled:opacity-60 text-lg active:scale-[0.98] transition"
    >
      {loading ? "Starting..." : offer ? "Start FREE Chat — 5 Minutes" : "Start Chat"}
    </button>

    </>
  );
}
