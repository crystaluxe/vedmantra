import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";

export async function directory() {
  return prisma.$queryRaw`
    SELECT a.id,a.name,a.skills,a.online,a.price,a.image,a.rating,r.qualification
    FROM "Astrologer" a LEFT JOIN mobile.roster r ON a.id=r.id
    LEFT JOIN mobile.homepage_order h ON h.singleton
    WHERE r.active IS DISTINCT FROM false
    ORDER BY (a.online IS TRUE) DESC, array_position(h.ids,a.id) NULLS LAST, a.id`;
}

export async function historicalNames(chats) {
  if (!chats.length) return chats;
  const records = await prisma.$queryRaw`
    SELECT session_id,original_name,automated FROM mobile.past_sessions
    WHERE session_id IN (${Prisma.join(chats.map(c=>c.id))})`;
  const byId = new Map(records.map(r=>[r.session_id,r]));
  return chats.map(c=>{
    const past=byId.get(c.id);
    if (!past) return c;
    return {...c, astrologer:{...c.astrologer, name:(past.automated?"Archived automated chat · ":"")+past.original_name}};
  });
}
