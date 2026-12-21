import { handleMessages } from "@/lib/chat-messages";
export async function GET(request){return handleMessages(request,true);}
