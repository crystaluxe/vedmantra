import {isIP} from "node:net";
import geo from "geoip-country";

export const dynamic = "force-dynamic";
export function GET(request){
  // Railway sets X-Real-IP at its public ingress. Never use client country hints.
  const ip=request.headers.get("x-real-ip");
  let india=false;
  try {
    india=!!ip && !!isIP(ip) && geo.lookup(ip)?.country==="IN";
  } catch { /* Unknown locations require opt-in. */ }
  return Response.json({india},{headers:{"Cache-Control":"private, no-store"}});
}
