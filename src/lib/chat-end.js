import { chatAccess } from "@/lib/chat-access";
import { prisma } from "@/lib/prisma";
export async function handleEnd(request,staff=false) {
  try {
    const { chatSessionId } = await request.json();

    if (!chatSessionId) {
      return Response.json(
        {
          success: false,
          error: "Chat session is required",
        },
        {
          status: 400,
        }
      );
    }

    if (!staff) {
      const denied=await chatAccess(request,{sessionId:Number(chatSessionId)});
      if (denied) return denied;
    }
    const chatSession = await prisma.chatSession.update({
      where: {
        id: Number(chatSessionId),
      },
      data: {
        status: "ENDED",
        endedAt: new Date(),
      },
    });

    return Response.json({
      success: true,
      chatSession,
    });
  } catch (error) {
    console.error("END_CHAT_ERROR", error);

    return Response.json(
      {
        success: false,
        error: "Unable to end chat",
      },
      {
        status: 500,
      }
    );
  }
}
