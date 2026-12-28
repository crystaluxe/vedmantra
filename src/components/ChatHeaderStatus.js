"use client";
import {useContext} from "react";
import {RoomStatus} from "./ChatWindow";

export default function ChatHeaderStatus({initialStatus}) {
  const [current] = useContext(RoomStatus);
  const status = current || initialStatus || "ACTIVE";
  const normalizedStatus = String(status || "").toUpperCase();
  const isQueued = normalizedStatus === "QUEUED";
  const isEnded = normalizedStatus === "ENDED";
  const isPaused = normalizedStatus === "PAUSED_FREE" || normalizedStatus==="RECHARGING";

  return (
    <div className="flex items-center gap-1.5 mt-0.5">
      <span
        className={`w-1.5 h-1.5 rounded-full ${
          isEnded ? "bg-red-500" : isQueued || isPaused ? "bg-amber-500" : "bg-green-500"
        }`}
      ></span>
      <span
        className={`text-[11px] font-semibold ${
          isEnded
            ? "text-red-600"
            : isQueued
            ? "text-amber-700"
            : "text-[#287A3E]"
        }`}
      >
        {isEnded ? "Ended" : isPaused ? "Recharge to continue" : isQueued ? "Waiting" : "Active"}
      </span>
    </div>
  );
}
