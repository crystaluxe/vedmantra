import { handleEnd } from "@/lib/chat-end";
export async function POST(request){return handleEnd(request,false);}
