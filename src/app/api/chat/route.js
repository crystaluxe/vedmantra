import { chatAccess } from "@/lib/chat-access";
import { historicalNames } from "@/lib/consultants";
import { prisma } from "@/lib/prisma";

export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const userId = Number(searchParams.get("userId"));

    if (!userId) {
      return Response.json(
        { success: false, error: "User ID is required" },
        { status: 400 }
      );
    }

    const denied = await chatAccess(request,{userId});
    if (denied) return denied;
    const chats = await prisma.chatSession.findMany({
      where: { userId },
      include: {
        astrologer: true,
        messages: {
          orderBy: { createdAt: "desc" },
          take: 1,
        },
      },
      orderBy: { startedAt: "desc" },
    });

    return Response.json({
      success: true,
      chats: await historicalNames(chats.map(chat=>chat.liveOnly?{...chat,messages:[]}:chat)),
    });
  } catch (error) {
    console.error("CHAT_LIST_ERROR", error);

    return Response.json(
      { success: false, error: "Unable to fetch chats" },
      { status: 500 }
    );
  }
}