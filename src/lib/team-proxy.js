// The mobile service authenticates every operation and checks the assignment again on writes.
const general = [
  "intake",
  "panelSession",
  "staffProfiles",
  "staffAvailability",
  "staffList",
  "staffRead",
  "staffJoin",
  "staffSend",
  "staffEnd",
];
const host = "https://vedmantra-mobile-production.up.railway.app/api/mobile/";
export async function forward(req, admin = false, homepageOrder) {
  const json = (body, status) =>
    Response.json(body, {
      status,
      headers: { "Cache-Control": "private, no-store" },
    });
  const token = req.headers.get("x-team-token");
  if (
    !token ||
    !req.headers.get("content-type")?.startsWith("application/json")
  )
    return json({ error: "Sign in again" }, 401);
  const input = await req.json().catch(() => null);
  const ordering = admin && input?.op === "adminOrder";
  const allowed = admin
    ? ["adminUsers","adminPermission","adminOverview","adminInsights","adminCustomer","adminActivity", "adminCredit", "adminOrder", "adminRoster", "adminSave", "adminReport", "adminDecline"]
    : ["checkoutTimeouts","checkoutStep", "partnerApply", "whatsappPreference"];
  if (!input || ![...general, ...allowed].includes(input.op))
    return json({ error: "Unavailable operation" }, 403);
  try {
    const response = await fetch(host + (ordering ? "adminRoster" : input.op), {
      method: "POST",
      cache: "no-store",
      redirect: "error",
      signal: AbortSignal.timeout(16000),
      headers: {
        Authorization: "Bearer " + token,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(ordering ? {} : input.data || {}),
    });
    const result = await response.json();
    if (ordering && response.ok && Array.isArray(result?.profiles)) {
      const output = await homepageOrder(result.profiles, input.data);
      return json(output, output.error ? 409 : 200);
    }
    if (response.ok && input.op === "staffList" && Array.isArray(result?.chats))
      globalThis.vedmantraSignals?.watch(req.headers.get("x-vm-signal"),result.chats);
    if (response.ok && result?.staff === true && String(input.data?.id) === result.id) {
      if (input.op === "staffRead" && !result.ended)
        globalThis.vedmantraSignals?.bind(req.headers.get("x-vm-signal"),Number(result.id),"staff");
      if (["staffJoin","staffEnd"].includes(input.op))
        globalThis.vedmantraSignals?.statusChanged(Number(result.id));
      if (["staffJoin","staffSend","staffEnd"].includes(input.op))
        globalThis.vedmantraSignals?.changed(Number(result.id),"customer");
    }
    return json(result, response.status);
  } catch {
    return json({ error: "Service unavailable. Please retry." }, 503);
  }
}
