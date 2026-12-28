"use client";
import useRoomSignals from "./useRoomSignals";
import { metric } from "@/lib/metrics";
import { chatRequest } from "@/lib/chat-request";
import ChatIntake from "./ChatIntake";
import ChartMessage from "./ChartMessage";
import LiveNotice from "./LiveNotice";
import { useRoomLifetime } from "./LiveNotice";
import { lowBalance } from "@/lib/live-chat";
import SiteDialog from "@/components/SiteDialog";
import { useSiteDialog } from "@/components/DialogProvider";

import {RoomStatus} from "./ChatWindow";
import { useContext, useEffect, useRef, useState } from "react";

function isEndedStatus(status) {
  return ["ENDED", "CLOSED", "COMPLETED", "INACTIVE"].includes(
    String(status || "").toUpperCase()
  );
}

export default function ChatBox({
  chatSessionId,
  initialMessages,
  initialStatus, initialLiveOnly, rate,
}) {
  const { notify, confirm: confirmDialog } = useSiteDialog();
  const [liveOnly,setLiveOnly]=useState(!!initialLiveOnly);
  const [messages, setMessages] = useState(initialMessages || []);
  useRoomLifetime();
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [walletBalance, setWalletBalance] = useState(0);
  const [showRechargePopup, setShowRechargePopup] = useState(false);
  const [freeSeconds, setFreeSeconds] = useState(0);
  const offerPopupShown = useRef(false);
  const resumeRequested = useRef(false);
  const [deductedAmount, setDeductedAmount] = useState(null);
  const [seconds, setSeconds] = useState(0);
  const [endingChat, setEndingChat] = useState(false);
  const [chatStatus, setChatStatus] = useState(initialStatus || "ACTIVE");
  const [chatEnded, setChatEnded] = useState(isEndedStatus(initialStatus));
  const [chatPaused, setChatPaused] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(true);

  const [,publishStatus] = useContext(RoomStatus);
  useEffect(() => { publishStatus(chatEnded ? "ENDED" : chatStatus); }, [chatStatus,chatEnded,publishStatus]);

  const messagesEndRef = useRef(null);
  const lastMessageIdRef = useRef(null);
  const notificationSoundRef = useRef(null);

  const [paid,setPaid]=useState(false);
  const [warning,setWarning]=useState(false);
  const [busy,setBusy]=useState(false);
  const warned=useRef(false);
  const holding=chatStatus==="RECHARGING";
  const low=paid && chatStatus==="ACTIVE" && !chatEnded && !chatPaused && lowBalance(walletBalance,rate);
  useEffect(()=>{
    if(!low){warned.current=false;setWarning(false);}
    else if(!warned.current){warned.current=true;setWarning(true);}
  },[low]);

  const changeHold=async(action)=>{
    if(busy||chatEnded)return;
    setBusy(true);
    try{
      const response=await chatRequest("/api/chat/deduct",{method:"POST",headers:{"Content-Type":"application/json"},
        body:JSON.stringify({chatSessionId,action})});
      const data=await safeJson(response);
      applyBilling(data);
      if(data.chatEnded)return;
      if(!data.success)throw new Error();
      if(data.recharging){
        setChatStatus("RECHARGING");
        if(action==="hold"){
          localStorage.setItem("vm-hold-"+chatSessionId,String(data.until-300000));
          window.location.assign(`/wallet?chatSessionId=${chatSessionId}&until=${data.until}`);
        }
      }else if(data.paused)setChatPaused(true);
      else setChatStatus("ACTIVE");
    }catch{
      await notify("Could not confirm the recharge hold. Check the chat status and retry.");
    }finally{setBusy(false);fetchStatus();}
  };

  const [offerIntake,setOfferIntake]=useState(initialStatus==="QUEUED");
  const chatQueued = String(chatStatus || "").toUpperCase() === "QUEUED";

  useEffect(() => {
    if (!chatSessionId) return;

    if (isEndedStatus(chatStatus)) {
      setChatEnded(true);

      const first = messages?.[0]?.createdAt
        ? new Date(messages[0].createdAt).getTime()
        : null;

      const last = messages?.length
        ? new Date(messages[messages.length - 1].createdAt).getTime()
        : null;

      if (first && last && last >= first) {
        setSeconds(Math.floor((last - first) / 1000));
      }

      return;
    }

    const holdKey="vm-hold-"+chatSessionId;
    if (holding) {
      if(!localStorage.getItem(holdKey))localStorage.setItem(holdKey,String(Date.now()));
      return;
    }
    if (chatQueued) {
      setOfferIntake(true);
      setSeconds(0);
      return;
    }

    const key = `chat-started-at-${chatSessionId}`;
    let startedAt = localStorage.getItem(key);

    if (!startedAt) {
      startedAt = new Date().toISOString();
      localStorage.setItem(key, startedAt);
    }

    const pausedAt=Number(localStorage.getItem(holdKey));
    if(pausedAt>0){
      startedAt=new Date(Math.min(Date.now(),Date.parse(startedAt)+Date.now()-pausedAt)).toISOString();
      localStorage.setItem(key,startedAt);
      localStorage.removeItem(holdKey);
    }
    const updateTimer = () => {
      if (chatEnded) return;

      const elapsed = Math.floor(
        (Date.now() - new Date(startedAt).getTime()) / 1000
      );

      setSeconds(elapsed);
    };

    updateTimer();

    if (chatEnded) return;

    const interval = setInterval(updateTimer, 1000);
    return () => clearInterval(interval);
  }, [chatSessionId, chatEnded, chatQueued, chatStatus]);

  useEffect(() => {
    if ("Notification" in window) Notification.requestPermission();
    notificationSoundRef.current = new Audio("/notification.mp3");
    notificationSoundRef.current.preload = "auto";
  }, []);

  const safeJson = async (res) => {
    const text = await res.text();
    try {
      return JSON.parse(text);
    } catch {
      return { success: false, error: text || "Invalid server response" };
    }
  };

  const playSound = async () => {
    if (!soundEnabled || chatEnded) return;

    try {
      if (!notificationSoundRef.current) return;
      notificationSoundRef.current.currentTime = 0;
      await notificationSoundRef.current.play();
    } catch (error) {
      console.error("NOTIFICATION_SOUND_ERROR", error);
    }
  };

  const unlockSound = async () => {
    try {
      if (!notificationSoundRef.current) return;
      notificationSoundRef.current.volume = 0.6;
      await notificationSoundRef.current.play();
      notificationSoundRef.current.pause();
      notificationSoundRef.current.currentTime = 0;
      setSoundEnabled(true);
    } catch (error) {
      console.error("SOUND_UNLOCK_ERROR", error);
      setSoundEnabled(true);
    }
  };

  const fetchWallet = async () => {
    try {
      const user = JSON.parse(localStorage.getItem("astro-user") || "null");
      if (!user?.id) return;
      const res = await fetch(`/api/wallet?userId=${user.id}`, { cache: "no-store" });
      const data = await safeJson(res);
      if (data.success && data.wallet) setWalletBalance(data.wallet.balance);
    } catch (error) {
      console.error("FETCH_WALLET_ERROR", error);
    }
  };

  const {binding,typing,signal} = useRoomSignals(chatSessionId, !chatEnded && !chatPaused, () => {
    fetchMessages();
    fetchStatus();
  });
  const messageRead = useRef(0);
  const appliedRead = useRef(0);
  const fetchMessages = async () => {
    if (!chatSessionId) return;

    try {
      const serial = ++messageRead.current;
      const res = await chatRequest(
        `/api/chat/messages?chatSessionId=${chatSessionId}`,
        { cache: "no-store", headers:binding.current ? {"x-vm-signal":binding.current} : {} }
      );

      const data = await safeJson(res);
      if (data.success) {
        if (serial < appliedRead.current) return;
        appliedRead.current = serial;
        if (data.discarded) return;
        const newMessages = data.messages || [];
        const latestMessage =
          newMessages.length > 0 ? newMessages[newMessages.length - 1] : null;

        if (
          !chatEnded &&
          latestMessage &&
          latestMessage.sender === "ADMIN" &&
          latestMessage.id !== lastMessageIdRef.current
        ) {
          const alreadyHadMessages = lastMessageIdRef.current !== null;
          lastMessageIdRef.current = latestMessage.id;

          if (alreadyHadMessages) {
            await playSound();

            if (
              "Notification" in window &&
              Notification.permission === "granted"
            ) {
              new Notification("Vedmantra", {
                body: "Your astrologer has replied.",
                icon: "/favicon.ico",
              });
            }
          }
        }

        if (serial < appliedRead.current) return;
        setMessages(prev => prev.length === newMessages.length && prev.every((m,i) =>
          m.id === newMessages[i].id && m.message === newMessages[i].message && m.sender === newMessages[i].sender &&
          m.createdAt === newMessages[i].createdAt && !m.pending) ? prev : newMessages);
      }
    } catch (error) {
      console.error("FETCH_MESSAGES_ERROR", error);
    }
  };

  const fetchStatus = async () => {
    if (!chatSessionId) return;

    try {
      const res = await chatRequest(
        `/api/chat/status?chatSessionId=${chatSessionId}`,
        { cache: "no-store" }
      );

      const data = await safeJson(res);

      if (!data.success || !data.chat?.status) return;

      if(data.chat.liveOnly)setLiveOnly(true);
      const nextStatus = data.chat.status;
      setPaid(nextStatus==="ACTIVE" && data.chat.freeMinutesRemaining===0);
      if(nextStatus==="ACTIVE")setChatPaused(false);
      setFreeSeconds(data.chat.freeSecondsRemaining || 0);
      if (data.chat.showFreeRechargePopup) {
        setChatPaused(true);
        if (!offerPopupShown.current) {
          offerPopupShown.current = true;
          setShowRechargePopup(true);
        }
      }

      if(nextStatus==="ACTIVE" && chatSessionId)metric("chat_conversion",{},String(chatSessionId));
      setChatStatus((currentStatus) => {
        if (
          String(currentStatus || "").toUpperCase() === "QUEUED" &&
          String(nextStatus || "").toUpperCase() === "ACTIVE"
        ) {
          localStorage.setItem(
            `chat-started-at-${chatSessionId}`,
            new Date().toISOString()
          );
        }

        return nextStatus;
      });

      if (isEndedStatus(nextStatus)) {
        setChatEnded(true);
      }
    } catch (error) {
      console.error("FETCH_CHAT_STATUS_ERROR", error);
    }
  };

  const applyBilling = (data) => {
    if (data.balance != null) setWalletBalance(data.balance);
    setFreeSeconds(data.freeSecondsRemaining || 0);
    if (data.showFreeRechargePopup) {
      setChatPaused(true);
      setChatStatus("PAUSED_FREE");
      if (!offerPopupShown.current) {
        offerPopupShown.current = true;
        setShowRechargePopup(true);
      }
    }
    if (data.deducted > 0) {
      setDeductedAmount(data.deducted);
      setTimeout(() => setDeductedAmount(null), 2500);
    }
    if (data.chatEnded || data.code === "CHAT_ENDED") setChatEnded(true);
  };

  const resumeConsultation = async () => {
    try {
    const res = await chatRequest("/api/chat/deduct", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ chatSessionId: Number(chatSessionId), resume: true }) });
    const data = await safeJson(res);
    applyBilling(data);
    if (data.success && !data.paused && !data.chatEnded) {
      setChatPaused(false);
      setChatStatus("ACTIVE");
      setShowRechargePopup(false);
    }
    } catch {
      await notify("Unable to resume your consultation. Please try again.");
    }
  };

  useEffect(() => {
    if (chatEnded && liveOnly) return;
    fetchMessages();
    fetchWallet();
    if (!resumeRequested.current && new URLSearchParams(window.location.search).get("return") === "1") {
      resumeRequested.current=true;
      window.history.replaceState(null,"",window.location.pathname);
      changeHold("resume");
    } else if (!resumeRequested.current && new URLSearchParams(window.location.search).get("resume") === "1") {
      resumeRequested.current = true;
      resumeConsultation().then(fetchStatus);
    } else {
      fetchStatus();
    }

    // Coalesce slow background reads, without delaying a send or a socket update.
    let reading = false;
    const messageInterval = setInterval(async () => {
      if (reading) return;
      reading = true;
      try { await fetchMessages(); } finally { reading = false; }
    }, 2000);
    const walletInterval = setInterval(fetchWallet, 5000);
    const statusInterval = setInterval(fetchStatus, 3000);

    const deductionInterval = setInterval(async () => {
      if (!chatSessionId || chatEnded || chatPaused || chatQueued) return;

      try {
        const res = await chatRequest("/api/chat/deduct", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ chatSessionId: Number(chatSessionId) }),
        });

        const data = await safeJson(res);

        applyBilling(data);
      } catch (error) {
        console.error("DEDUCTION_ERROR", error);
      }
    }, 5000);

    return () => {
      clearInterval(messageInterval);
      clearInterval(walletInterval);
      clearInterval(statusInterval);
      clearInterval(deductionInterval);
    };
  }, [chatSessionId, chatEnded, chatPaused, chatQueued, soundEnabled, liveOnly]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" });
  }, [messages.length]);

  const postMessageToServer = async (payload) => {
    const endpoints = ["/api/chat/message", "/api/chat/messages"];
    let lastError = null;

    for (const endpoint of endpoints) {
      try {
        const res = await chatRequest(endpoint, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });

        if (res.status === 404 || res.status === 405) {
          lastError = `Route not found: ${endpoint}`;
          continue;
        }

        return await safeJson(res);
      } catch (error) {
        lastError = error;
      }
    }

    return {
      success: false,
      error: lastError?.message || lastError || "Unable to connect to chat API",
    };
  };

  const sendMessage = async () => {
    const cleanMessage = input.trim();

    if (
      !cleanMessage ||
      sending ||
      !chatSessionId ||
      chatEnded ||
      holding || busy || chatPaused ||
      chatQueued
    ) {
      return;
    }

    const tempMessage = {
      id: `temp-${Date.now()}`,
      chatSessionId: Number(chatSessionId),
      message: cleanMessage,
      sender: "USER",
      createdAt: new Date().toISOString(),
      pending: true,
    };

    try {
      setSending(true);
      setMessages((prev) => [...prev, tempMessage]);
      setInput("");

      const data = await postMessageToServer({
        chatSessionId: Number(chatSessionId),
        message: cleanMessage,
        sender: "USER",
      });


      if (!data.success) {
        setMessages((prev) => prev.filter((msg) => msg.id !== tempMessage.id));
        if (data.code === "FREE_OFFER_ENDED") { applyBilling(data); return; }
        await notify(data.error || "Unable to send message");
        return;
      }

      await fetchMessages();
    } catch (error) {
      console.error("SEND_MESSAGE_CLIENT_ERROR", error);
      setMessages((prev) => prev.filter((msg) => msg.id !== tempMessage.id));
      await notify("Something went wrong while sending message.");
    } finally {
      setSending(false);
    }
  };

  const endChat = async () => {
    if (endingChat || !chatSessionId || chatEnded) return;

    const confirmed = await confirmDialog(
      liveOnly ? "End this consultation? Billing will stop. Read delivered messages before you leave this screen." : "End this consultation?"
    );
    if (!confirmed) return;

    try {
      setEndingChat(true);

      const res = await chatRequest("/api/chat/end", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ chatSessionId: Number(chatSessionId) }),
      });

      const data = await safeJson(res);

      if (!data.success) {
        await notify(data.error || "Unable to end chat");
        return;
      }

      setChatEnded(true);
      setInput("");
    } catch (error) {
      console.error("END_CHAT_ERROR", error);
      await notify("Unable to end chat");
    } finally {
      setEndingChat(false);
    }
  };

  const formatTime = () => {
    const mins = Math.floor(seconds / 60).toString().padStart(2, "0");
    const secs = (seconds % 60).toString().padStart(2, "0");
    return `${mins}:${secs}`;
  };

  return (
    <>
      <section className="shrink-0 bg-[#FFFDF9]/95 border-b border-[#E9DDCF] px-3 py-2">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <div className="h-8 px-3 rounded-full bg-[#F4E9DC] border border-[#E5D5C2] flex items-center gap-1.5">
              <span
                className={`w-1.5 h-1.5 rounded-full ${
                  chatEnded ? "bg-red-500" : "bg-green-500"
                }`}
              ></span>
              <span className="text-[11px] font-bold text-[#5D4031]">
                {holding ? "Paused" : chatPaused
                  ? "Recharge"
                  : chatEnded
                  ? "Ended"
                  : chatQueued
                  ? "Waiting"
                  : "Live"}{" "}
                ·{" "}
                {formatTime()}
              </span>
            </div>

            {!chatEnded && <span className="text-xs font-bold">₹{walletBalance}</span>}
            {deductedAmount && !chatEnded && (
              <span className="text-[11px] font-bold text-[#8B1E14]">
                ₹{deductedAmount} deducted
              </span>
            )}
          </div>

          <div className="flex items-center gap-1.5">
            {!chatEnded && (
              <button
                onClick={() => {
                  const next = !soundEnabled;
                  setSoundEnabled(next);
                  if (next) unlockSound();
                }}
                className="h-8 w-8 rounded-full bg-[#F4E9DC] border border-[#E5D5C2] text-[13px]"
              >
                {soundEnabled ? "🔊" : "🔇"}
              </button>
            )}

            {!chatEnded && (
              <button
                onClick={endChat}
                disabled={endingChat}
                className="h-8 px-3 rounded-full bg-[#3A1D12] text-white text-[11px] font-bold disabled:opacity-50"
              >
                {endingChat ? "Ending" : "End"}
              </button>
            )}
          </div>
        </div>
        {freeSeconds > 0 && <p role="status" className="mt-2 text-center text-xs font-semibold text-[#482f07]">First consultation free · {Math.floor(freeSeconds / 60)}:{String(freeSeconds % 60).padStart(2, "0")} remaining</p>}
      </section>

      <section
        className="relative flex-1 overflow-y-auto px-3 py-3 space-y-2.5 bg-[#FAF7F2]"
        style={{
          backgroundImage:
            "radial-gradient(circle at 0% 100%, rgba(133, 89, 47, 0.08), transparent 32%)",
        }}
      >
        <div className="flex justify-center py-1">
          <div className="px-3 py-1 rounded-full bg-[#EFE5D8] text-[#7A624D] text-[10px] font-semibold">
            Today
          </div>
        </div>

        {offerIntake && !chatEnded && !holding && !chatPaused && <ChatIntake key={chatSessionId} id={chatSessionId}/>}
        {messages.length === 0 && !chatEnded && (
          <div className="flex justify-start">
            <div className="max-w-[76%] bg-white text-[#21150F] rounded-2xl rounded-tl-md px-3 py-2 shadow-sm border border-[#EFE7DD]">
              <p className="text-[13px] leading-5">
                {chatQueued
                  ? "Astrologer will join this chat shortly."
                  : "Namaste 🙏 Batayein, kis baat par guidance chahiye?"}
              </p>
              <p className="text-[9px] text-[#9B8A7A] mt-1 text-right">
                Just now
              </p>
            </div>
          </div>
        )}

        {chatQueued && !chatEnded && messages.length > 0 && (
          <div className="vm-wait flex justify-center py-2">
            <div className="bg-white border border-[#E3D5C4] text-[#3A1D12] px-4 py-2 rounded-full text-[11px] font-extrabold shadow-sm">
              Astrologer will join this chat shortly
            </div>
          </div>
        )}

        {messages.map((msg) => {
          const isUser = msg.sender === "USER";

          return (
            <div
              key={msg.id}
              className={`vm-bubble flex ${isUser ? "justify-end" : "justify-start"}`}
            >
              <div
                className={`max-w-[78%] px-3 py-2 shadow-sm border ${
                  isUser
                    ? "bg-[#fff0a3] border-[#f7dc60] text-[#1B2514] rounded-2xl rounded-tr-md"
                    : "bg-white border-[#EFE7DD] text-[#21150F] rounded-2xl rounded-tl-md"
                } ${msg.pending ? "opacity-70" : ""}`}
              >
                <div className="text-[13.5px] leading-5 break-words">
                  {isUser?msg.message:<ChartMessage body={msg.message}/>}
                </div>

                <div className="flex justify-end items-center gap-1 mt-0.5">
                  <span className="text-[9px] text-[#9B8A7A]">
                    {msg.pending
                      ? "Sending"
                      : new Date(msg.createdAt).toLocaleTimeString("en-IN", {
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                  </span>

                  {isUser && !msg.pending && (
                    <span className="text-[9px] text-[#4B9DD8]">✓✓</span>
                  )}
                </div>
              </div>
            </div>
          );
        })}

        {chatPaused && !chatEnded && (
          <div className="space-y-2 py-2">
            <div className="flex justify-center">
              <div className="bg-white border border-[#E3D5C4] text-[#3A1D12] px-3 py-1.5 rounded-full text-[10px] font-extrabold shadow-sm">
                CHAT PAUSED
              </div>
            </div>
            <p className="text-center text-xs text-[#6F5B49] leading-5 px-6">
              Wallet balance is low. Please recharge to continue.
            </p>
            <a href={`/wallet?chatSessionId=${chatSessionId}`} className="block text-center text-xs font-semibold text-[#482f07] underline">Recharge wallet →</a>
            {walletBalance > 0 && <button onClick={resumeConsultation} className="block w-full text-center text-xs font-semibold text-[#482f07]">Continue with wallet balance</button>}
          </div>
        )}

        {chatEnded && (
          <div className="flex justify-center pt-2">
            <div className="bg-white border border-red-200 text-red-600 px-4 py-2 rounded-full text-[11px] font-extrabold shadow-sm">
              Consultation ended
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </section>
      {typing && !chatQueued && !holding && <div role="status" className="vm-writing">Astrologer is typing</div>}

      <SiteDialog open={showRechargePopup && !chatEnded} title="Please recharge to continue" message="Your first 5 free minutes are complete. Add wallet balance to continue this consultation." onDismiss={() => setShowRechargePopup(false)}>
        <p className="mb-5 rounded-2xl border border-[#E8D7DC] bg-[#F8EEF2] px-4 py-3 text-sm text-[#482f07]">Choose a wallet pack to continue</p>
        <a href={`/wallet?chatSessionId=${chatSessionId}`} className="block rounded-full bg-[#ffdb32] text-[#251b09]! px-5 py-4 text-sm font-semibold text-white hover:bg-[#ffcd16]">Recharge wallet →</a>
        {walletBalance > 0 && <button onClick={resumeConsultation} className="mt-3 rounded-full px-5 py-3 text-sm font-medium text-[#482f07]">Continue with wallet balance</button>}
        <button type="button" onClick={() => setShowRechargePopup(false)} className="mt-3 rounded-full px-5 py-3 text-sm font-medium text-[#6c604d]">Not now</button>
      </SiteDialog>
      <SiteDialog open={low && warning} title="Your balance is low" onDismiss={()=>setWarning(false)}
        message={`₹${walletBalance} left at ₹${rate}/min. Your chat will end when the balance runs out. Recharge now to pause billing and messages for up to 5 minutes.`}>
        <button disabled={busy} onClick={()=>changeHold("hold")} className="block w-full rounded-full bg-yellow-400 py-3 font-bold text-black">{busy?"Checking…":"Recharge now"}</button>
        <button className="mt-3 py-2" onClick={()=>setWarning(false)}>Keep chatting</button>
      </SiteDialog>
      {holding && !chatEnded && <div className="bg-amber-100 text-center py-3 text-sm font-bold">
        Billing paused · <button disabled={busy} onClick={()=>changeHold("hold")} className="underline">Wallet</button> · <button disabled={busy} onClick={()=>changeHold("resume")} className="underline">Resume chat</button>
      </div>}
      {low && !warning && <button className="bg-yellow-400 py-2 text-sm font-bold text-black" disabled={busy} onClick={()=>changeHold("hold")}>₹{walletBalance} left · Recharge now</button>}
      {liveOnly && <LiveNotice ended={chatEnded} hasMessages={!!messages.length} />}
      {!chatEnded ? (
        <footer className="shrink-0 bg-[#FFFDF9] border-t border-[#E9DDCF] px-3 py-2.5">
          <div className="flex items-center gap-2">
            <input
              type="text"
              value={input}
              disabled={busy || holding || chatPaused || chatQueued}
              onChange={(e) => {setInput(e.target.value);signal(e.target.value);}}
              onFocus={unlockSound}
              onKeyDown={(e) => {
                if (e.key === "Enter") sendMessage();
              }}
              placeholder={
                chatPaused
                  ? "Recharge required"
                  : chatQueued
                  ? "Waiting for astrologer..."
                  : "Type your message..."
              }
              className="min-w-0 flex-1 h-11 rounded-full bg-[#F8F1E8] border border-[#E5D5C2] px-4 outline-none disabled:opacity-60 text-[13.5px] text-[#21150F] placeholder:text-[#9B8A7A]"
            />

            <button
              onClick={sendMessage}
              disabled={sending || !input.trim() || busy || holding || chatPaused || chatQueued}
              className="shrink-0 w-11 h-11 rounded-full bg-[#3A1D12] text-white text-[15px] font-bold flex items-center justify-center shadow-md disabled:opacity-45"
            >
              {sending ? "…" : "➤"}
            </button>
          </div>
        </footer>
      ) : (
        <footer className="shrink-0 bg-[#FFFDF9] border-t border-[#E9DDCF] px-3 py-3">
          <p className="text-center text-[12px] font-semibold text-[#8B735E]">
            Consultation ended · <a href="/chat" className="underline">Close and return to My Chats</a>
          </p>
        </footer>
      )}
    </>
  );
}
