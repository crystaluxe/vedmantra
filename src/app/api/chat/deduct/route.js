import { chatAccess } from "@/lib/chat-access";
import { prisma } from "@/lib/prisma";
import { billConsultation } from "@/lib/consultation-billing";
export async function POST(request) {
  try {
    const body = await request.json();
    const id = Number(body.chatSessionId);
    if (!Number.isSafeInteger(id) || id < 1) return Response.json({ success: false, error: "Valid chat session ID required" }, { status: 400 });
    const denied = await chatAccess(request,{sessionId:id});
    if (denied) return denied;
    if(body.action==="hold")await billConsultation(prisma,id);
    if(body.action==="hold"||body.action==="resume"){
      await prisma.$queryRaw`SELECT mobile.recharge(${id}::integer,${body.action}::text)`;
    }
    return Response.json(await billConsultation(prisma, id, { resume: body.resume === true }));
  } catch (error) {
    console.error("CHAT_DEDUCTION_ERROR", error);
    return Response.json({ success: false, error: "Unable to update consultation balance" }, { status: 500 });
  }
}