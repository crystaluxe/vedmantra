import {portrait} from "@/lib/portrait.mjs";
import ChatWindow from "@/components/ChatWindow";
import SolarArt from "@/components/SolarArt";
import { Suspense } from "react";
import AdvisorDirectory from "@/components/AdvisorDirectory";
import { publicDirectory, historicalNames } from "@/lib/consultants";
import { prisma } from "@/lib/prisma";
import ChatBox from "@/components/ChatBox";
import ChatHeaderStatus from "@/components/ChatHeaderStatus";

// The directory is secondary. Its loading or failure must never block the room.
async function BrowseDuringChat() {
  try {
    const advisors = await publicDirectory();
    return <div className="vm-browse"><AdvisorDirectory keepChat uniqueAstrologers={advisors}/></div>;
  } catch {
    return null;
  }
}

export default async function LiveChatPage({ params }) {
  const resolvedParams = await params;
  const chatSessionId = Number(resolvedParams.id);

  const chatSession = await prisma.chatSession.findUnique({
    where: { id: chatSessionId },
    include: {
      astrologer: true,


    },
  });

  if (!chatSession) {
    return (
      <main className="min-h-screen flex items-center justify-center bg-[#FAF7F2] text-[#1F130D]">
        <p className="text-sm font-semibold">Chat session not found</p>
      </main>
    );
  }

  const [{astrologer}] = await historicalNames([chatSession]);


  return (
    <main className="vm-session">
      <SolarArt/>
      <Suspense fallback={null}><BrowseDuringChat/></Suspense>
      <ChatWindow name={astrologer.name}>
        <header className="shrink-0 z-40 bg-[#FFFDF9]/92 backdrop-blur-xl border-b border-[#E7D9C7] px-3 py-2.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <a
                href="/chat"
                className="w-8 h-8 rounded-full bg-[#F3E8DA] border border-[#E6D8C5] flex items-center justify-center text-[17px] font-bold shrink-0"
              >
                ←
              </a>

              <img
                src={portrait(astrologer.image)} decoding="async"
                alt={astrologer.name}
                className="w-10 h-10 rounded-full object-cover border border-[#E1CFB8] shrink-0"
              />

              <div className="min-w-0">
                <h1 className="font-bold tracking-[-0.02em] text-[15px] leading-tight truncate">
                  {astrologer.name}
                </h1>

                <ChatHeaderStatus
                  chatSessionId={chatSession.id}
                  initialStatus={chatSession.status}
                />
              </div>
            </div>

            <div className="shrink-0 text-right">
              <p className="text-[10px] text-[#8B735E] font-semibold leading-none">
                Session
              </p>
              <p className="text-[15px] font-extrabold text-[#2B160E] leading-tight mt-0.5">
                #{chatSession.id}
              </p>
            </div>
          </div>
        </header>

        <ChatBox
          chatSessionId={chatSession.id}
          key={chatSession.id}
          initialLiveOnly={chatSession.liveOnly} rate={astrologer.price}
          initialMessages={[]}
          initialStatus={chatSession.status}
        />
      </ChatWindow>
    </main>
  );
}
