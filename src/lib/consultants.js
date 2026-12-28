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

// Share only the public listing. Detail, availability checks and billing stay fresh.
let snapshot, expires = 0, flight;
export async function publicDirectory() {
  if (snapshot && Date.now() < expires) return snapshot;
  if (!flight) {
    flight = directory().then(rows => {
      snapshot = rows;
      expires = Date.now() + 4000;
      return rows;
    }).finally(() => { flight = undefined; });
  }
  return flight;
}

// Follow the same eligibility rule as customer feedback. Count a session once,
// including private chats whose messages have already been discarded.
export async function completedConsultations(id) {
  try {
    const [row] = await prisma.$queryRaw`
      SELECT count(*)::int AS completed FROM "ChatSession" c
      LEFT JOIN mobile.roster r ON r.id=c."astrologerId"
      WHERE c."astrologerId"=${id}::int AND c.status='ENDED'
        AND c.id > COALESCE(r.since_id,0)
        AND NOT EXISTS (SELECT 1 FROM mobile.past_sessions h WHERE h.session_id=c.id AND h.automated)
        AND (EXISTS (SELECT 1 FROM mobile.reply_ids i WHERE i.session_id=c.id)
          OR EXISTS (SELECT 1 FROM "ChatMessage" m WHERE m."chatSessionId"=c.id
                     AND m.sender IN ('ADMIN','ASTROLOGER')))`;
    return row.completed;
  } catch (error) {
    console.warn("Advisor count unavailable", error.code);
    return null;
  }
}
