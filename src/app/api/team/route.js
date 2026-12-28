import { forward } from "@/lib/team-proxy";
export function POST(request) {
  return forward(request, false);
}
