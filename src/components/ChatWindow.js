"use client";
import { createContext, useState } from "react";
import { FiMaximize2,FiMinimize2,FiMinus,FiMessageCircle } from "react-icons/fi";

export const RoomStatus = createContext(null);

export default function ChatWindow({children,name}){
  const [mode,setMode]=useState("normal");
  const state = useState(null);
  return <RoomStatus.Provider value={state}><div className={`vm-room ${mode}`}>
    <div className="vm-size">
      <button aria-label="Minimize chat" onClick={()=>setMode("small")}><FiMinus/></button>
      <button aria-label={mode==="large"?"Restore chat":"Expand chat"} onClick={()=>setMode(mode==="large"?"normal":"large")}>
        {mode==="large"?<FiMinimize2/>:<FiMaximize2/>}
      </button>
    </div>
    {mode==="small" && <button className="vm-restore" onClick={()=>setMode("normal")}><FiMessageCircle/> Open messages · {name}</button>}
    {children}
  </div></RoomStatus.Provider>
}
