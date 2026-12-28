import { prisma } from "@/lib/prisma";
import { getApps, initializeApp } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { ownsChat } from "./live-chat";

export async function verifiedPhone(request) {
  const fail = status => Response.json({success:false,error:"Sign in with the consultation account."},
    {status,headers:{"Cache-Control":"no-store"}});
  const token = request.headers.get("authorization")?.match(/^Bearer (\S+)$/)?.[1];
  if (!token) return fail(401);
  let phone;
  try {
    const app=getApps().find(a=>a.name==="web-chat") ||
      initializeApp({projectId:"vedmantra-b1031"},"web-chat");
    const decoded = await getAuth(app).verifyIdToken(token);
    phone = decoded.phone_number;
    if (!phone || decoded.firebase.sign_in_provider !== "phone") return fail(401);
  } catch { return fail(401); }
  return phone;
}

export async function verifiedCustomer(request) {
  const phone=await verifiedPhone(request);
  if(phone instanceof Response)return phone;
  const fail=status=>Response.json({success:false,error:"Use the consultation account."},{status});
  const owner = await prisma.user.findUnique({where:{phone},select:{id:true}});
  if (!owner) return fail(403);
  return owner;
}

export async function chatAccess(request,{userId,sessionId}) {
  const owner=await verifiedCustomer(request);
  if(owner instanceof Response)return owner;
  const fail = status => Response.json({success:false,error:"Use the consultation account."},{status});
  if (sessionId !== undefined) {
    if (!Number.isSafeInteger(sessionId) || sessionId < 1) return fail(403);
    const session = await prisma.chatSession.findUnique({where:{id:sessionId},select:{userId:true}});
    if (!ownsChat(owner.id,session?.userId)) return fail(403);
  } else if (!ownsChat(owner.id,userId)) return fail(403);
  return null;
}
