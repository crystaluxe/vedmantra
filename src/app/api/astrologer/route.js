import { directory } from "@/lib/consultants";
export async function GET() {
  const astrologers = await directory();
  return Response.json({success:true,astrologers},{headers:{"Cache-Control":"no-store"}});
}
