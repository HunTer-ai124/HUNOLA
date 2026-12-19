// Hunola Paystack function. Confirms a payment with Paystack, then marks the booking paid.
// Two ways in. 1) The website calls it after the popup. 2) Paystack calls it as a webhook.
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const SECRET = Deno.env.get("PAYSTACK_SECRET_KEY") ?? "";
const URL_ = Deno.env.get("SUPABASE_URL") ?? "";
const SERVICE = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};
const json = (o: unknown, status = 200) =>
  new Response(JSON.stringify(o), { status, headers: { ...cors, "Content-Type": "application/json" } });

async function hmac(body: string) {
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(SECRET), { name: "HMAC", hash: "SHA-512" }, false, ["sign"]);
  const sig = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(body));
  return Array.from(new Uint8Array(sig)).map((b) => b.toString(16).padStart(2, "0")).join("");
}

// ask Paystack if the money really arrived, then record it
async function confirm(reference: string) {
  const r = await fetch("https://api.paystack.co/transaction/verify/" + encodeURIComponent(reference), {
    headers: { Authorization: "Bearer " + SECRET },
  });
  const j = await r.json();
  if (!j.status || j.data.status !== "success") return { ok: false, error: "Payment not successful yet." };
  const m = /^HUN-([0-9a-f-]{36})-/.exec(reference);
  if (!m) return { ok: false, error: "Unknown payment reference." };
  const sb = createClient(URL_, SERVICE);
  const amount = Math.round(j.data.amount / 100);
  const { error } = await sb.rpc("mark_group_paid", { p_group: m[1], p_ref: reference, p_amount: amount });
  if (error) return { ok: false, error: error.message };
  return { ok: true };
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (!SECRET) return json({ ok: false, error: "Payments are not set up yet." }, 500);
  const raw = await req.text();

  // Paystack webhook
  const sig = req.headers.get("x-paystack-signature");
  if (sig) {
    if ((await hmac(raw)) !== sig) return json({ ok: false }, 401);
    const ev = JSON.parse(raw);
    if (ev.event === "charge.success" && ev.data?.reference) await confirm(ev.data.reference);
    return json({ ok: true });
  }

  // website call, needs a logged in user
  const token = (req.headers.get("authorization") ?? "").replace("Bearer ", "");
  const sb = createClient(URL_, SERVICE);
  const { data: u } = await sb.auth.getUser(token);
  if (!u?.user) return json({ ok: false, error: "Please log in again." }, 401);
  let body: { reference?: string } = {};
  try { body = JSON.parse(raw); } catch (_) { /* ignore */ }
  if (!body.reference) return json({ ok: false, error: "No reference." }, 400);
  // the reference must belong to this user's booking
  const gid = /^HUN-([0-9a-f-]{36})-/.exec(body.reference)?.[1];
  const { data: own } = await sb.from("bookings").select("id").eq("group_id", gid ?? "").eq("member_id", u.user.id).limit(1);
  if (!own?.length) return json({ ok: false, error: "This payment is not yours." }, 403);
  return json(await confirm(body.reference));
});
