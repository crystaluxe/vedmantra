import { chatAccess } from "@/lib/chat-access";
import { billConsultation } from "@/lib/consultation-billing";
import { prisma } from "@/lib/prisma";
import { getFirebaseAdmin } from "@/lib/firebase-admin";

async function sendPushToUser({ session, message }) {
  try {
    if (!session?.userId) return;

    const tokens = await prisma.userPushToken.findMany({
      where: { userId: session.userId },
    });

    const admin = getFirebaseAdmin();

    for (const tokenRow of tokens) {
      try {
        await admin.messaging().send({
          token: tokenRow.token,
          notification: {
            title: `New message from ${session.astrologer?.name || "Astrologer"}`,
            body: "Your astrologer has replied.",
          },
          webpush: {
            notification: {
              icon: "/favicon.ico",
              badge: "/favicon.ico",
            },
          },
        });

        console.log("PUSH_SENT", session.userId);
      } catch (pushError) {
        console.error("PUSH_SEND_ERROR", pushError);
      }
    }
  } catch (notificationError) {
    console.error("NOTIFICATION_ERROR", notificationError);
  }
}

export async function postMessage(request, role) {
  try {
    const { chatSessionId, message, sender } = await request.json();

    if (!chatSessionId || typeof message !== "string" || !message.trim() || message.length>1500 || (sender && sender!==role)) {
      return Response.json(
        { success: false, error: "Chat session and message are required" },
        { status: 400 }
      );
    }

    const denied = role==="USER" && await chatAccess(request,{sessionId:Number(chatSessionId)});
    if (denied) return denied;
    const billing = await billConsultation(prisma, Number(chatSessionId));
    if (billing.code === "FREE_OFFER_ENDED") return Response.json({ ...billing, success: false, error: "Please recharge to continue" }, { status: 402 });

    const session = await prisma.chatSession.findUnique({
      where: { id: Number(chatSessionId) },
      include: {
        astrologer: true,

      },
    });

    if (!session) {
      return Response.json(
        { success: false, error: "Chat session not found" },
        { status: 404 }
      );
    }

    if (session.status === "QUEUED") {
      return Response.json(
        {
          success: false,
          code: "CHAT_QUEUED",
          error: "Astrologer will join this chat shortly.",
        },
        { status: 409 }
      );
    }

    if (session.status !== "ACTIVE") {
      return Response.json(
        {
          success: false,
          code: "CHAT_ENDED",
          error: "This chat is not active.",
        },
        { status: 400 }
      );
    }

    const chatMessage = await prisma.chatMessage.create({
      data: {
        chatSessionId: Number(chatSessionId),
        sender: role,
        message,
      },
    });

    globalThis.vedmantraSignals?.changed(Number(chatSessionId), role==="ADMIN"?"customer":"staff");
    if (role === "ADMIN") {
      await sendPushToUser({ session, message });
    }

    return Response.json({
      success: true,
      message: chatMessage,
    });
  } catch (error) {
    console.error("SEND_MESSAGE_ERROR", error.code);

    return Response.json(
      { success: false, error: "Unable to send this message. Check the session status." },
      { status: 500 }
    );
  }
}
