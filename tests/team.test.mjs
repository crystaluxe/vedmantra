import { test } from "node:test";
import assert from "node:assert/strict";
import { forward } from "../src/lib/team-proxy.js";
test("partner route never forwards admin, arbitrary paths or unauthenticated writes", async (t) => {
  const req = (op, token = "test") =>
    new Request("https://localhost/api/team", {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-team-token": token },
      body: JSON.stringify({ op }),
    });
  const upstream = t.mock.method(globalThis, "fetch", async () =>
    Response.json({ ok: true }),
  );
  for (const op of [
    "adminOverview","adminPermission","adminUsers","adminInsights","adminCustomer","adminActivity", "adminCredit", "adminOrder",
    "adminSave",
    "adminRoster",
    "adminReport",
    "adminDecline",
    "../adminSave",
    "delete",
    "staffList?debug",
  ])
    assert.equal((await forward(req(op))).status, 403);
  assert.equal((await forward(req("staffSend", ""))).status, 401);
  assert.equal(upstream.mock.callCount(), 0);
  assert.equal((await forward(req("staffSend"))).status, 200);
  const [url, opts] = upstream.mock.calls[0].arguments;
  assert.equal(
    url,
    "https://vedmantra-mobile-production.up.railway.app/api/mobile/staffSend",
  );
  assert.equal(opts.headers.Authorization, "Bearer test");
  assert.equal(opts.redirect, "error");
});
