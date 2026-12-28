import { forward } from "@/lib/team-proxy";
import { prisma } from "@/lib/prisma";
import { completeOrder, validOrder } from "@/lib/advisor-order";

async function homepageOrder(profiles, data) {
  const conflict = {
    error: "The roster or order changed. Reopen Homepage order to refresh.",
  };
  if (data?.ids !== undefined) {
    if (!Number.isSafeInteger(data.revision) || !validOrder(profiles, data.ids))
      return conflict;
    const changed = await prisma.$executeRaw`
      UPDATE mobile.homepage_order SET ids=ARRAY(SELECT jsonb_array_elements_text(${JSON.stringify(data.ids)}::jsonb)::integer),
      revision=revision+1 WHERE singleton AND revision=${data.revision}`;
    return changed === 1 ? { saved: true } : conflict;
  }
  const [current] =
    await prisma.$queryRaw`SELECT ids,revision FROM mobile.homepage_order WHERE singleton`;
  return {
    ids: completeOrder(profiles, current.ids),
    revision: current.revision,
    profiles: profiles.map(({ id, name, online, active }) => ({
      id,
      name,
      online,
      active,
    })),
  };
}
export function POST(request) {
  return forward(request, true, homepageOrder);
}
