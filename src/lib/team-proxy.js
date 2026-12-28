// The mobile service authenticates every operation and checks the assignment again on writes.
const general = [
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
export async function forward(req, admin = false) {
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
  const allowed = admin
    ? ["adminRoster", "adminSave", "adminReport", "adminDecline"]
    : ["partnerApply"];
  if (!input || ![...general, ...allowed].includes(input.op))
    return json({ error: "Unavailable operation" }, 403);
  try {
    const response = await fetch(host + input.op, {
      method: "POST",
      cache: "no-store",
      redirect: "error",
      signal: AbortSignal.timeout(16000),
      headers: {
        Authorization: "Bearer " + token,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(input.data || {}),
    });
    return json(await response.json(), response.status);
  } catch {
    return json({ error: "Service unavailable. Please retry." }, 503);
  }
}
