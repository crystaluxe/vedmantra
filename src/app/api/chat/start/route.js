import { chatAccess } from "@/lib/chat-access";
import { prisma } from "@/lib/prisma";
import { beginConsultation } from "@/lib/consultation-billing";
export async function POST(request) {
  let customer=null,advisor=null;
  async function failure(reason){
    try{
      await prisma.$executeRaw`INSERT INTO mobile.chat_start_failures(customer,advisor,channel,reason)
        VALUES(${customer}::integer,${advisor}::integer,'Website',${reason})`;
    }catch{console.warn("Could not record chat start failure")}
  }
  try {
    const body = await request.json();
    const userId = Number(body.userId), astrologerId = Number(body.astrologerId);
    if (!Number.isSafeInteger(userId) || userId < 1 || !Number.isSafeInteger(astrologerId) || astrologerId < 1) return Response.json({ success: false, error: "Valid user and astrologer IDs are required" }, { status: 400 });
    const denied = await chatAccess(request,{userId});
    if (denied) {await failure("Sign-in required");return denied;}
    customer=userId;advisor=astrologerId;
    const result = await beginConsultation(prisma, { userId, astrologerId, rate:body.rate,freeOnly:body.freeOnly===true });
    if(!result.success)await failure(result.code==="INSUFFICIENT_BALANCE"?"Insufficient balance":result.error||"Unable to start");
    return Response.json(result, { status: result.httpStatus || 200 });
  } catch (error) {
    await failure("Service unavailable");
    return Response.json({ success: false, error: "Unable to start consultation. Please try again." }, { status: 500 });
  }
}