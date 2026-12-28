import { publicDirectory } from "@/lib/consultants";
export async function GET() {
  const astrologers = await publicDirectory();
  return Response.json({success:true,astrologers},{headers:{"Cache-Control":"no-store"}});
}
