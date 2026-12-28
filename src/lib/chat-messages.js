import { chatAccess } from "@/lib/chat-access";
import { prisma } from "@/lib/prisma";
import { roomResponse } from "@/lib/live-chat";
export async function handleMessages(request,staff=false) {
  try {
    const { searchParams } = new URL(request.url);

    const chatSessionId = Number(
      searchParams.get("chatSessionId")
    );

    if (!staff) {
      const denied=await chatAccess(request,{sessionId:Number(chatSessionId)});
      if (denied) return denied;
    }
    const chat = await prisma.chatSession.findUnique({
      where: {id:chatSessionId},
      select: {liveOnly:true,rechargeAt:true,status:true,messages:{orderBy:[{createdAt:"asc"},{id:"asc"}]}},
    });
    if (!chat) return Response.json({success:false},{status:404});
    if(chat.status==="RECHARGING" && chat.rechargeAt && +chat.rechargeAt+300000<=Date.now()){
      await prisma.$queryRaw`SELECT mobile.recharge(${chatSessionId}::integer,'check')`;
      return Response.json({success:true,discarded:true,messages:[]},{headers:{"Cache-Control":"private, no-store"}});
    }
    if (!staff && ["ACTIVE","QUEUED"].includes(chat.status))
      globalThis.vedmantraSignals?.bind(request.headers.get("x-vm-signal"),chatSessionId,"customer");
    return Response.json({success:true,...roomResponse(chat)}, {headers:{"Cache-Control":"private, no-store"}});
  } catch (error) {
    console.error(error);

    return Response.json(
      {
        success: false,
        error: "Unable to fetch messages",
      },
      {
        status: 500,
      }
    );
  }
}
