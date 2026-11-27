// room902 — In-Room Bar のカード決済（Stripe Checkout）
// 価格はお客さまの画面からではなく、必ずサーバー側の minibar.json から計算します。
// Netlify の環境変数 STRIPE_SECRET_KEY に Stripe のシークレットキーを設定してください。
import menu from "../../minibar.json";

export default async (req) => {
  if (req.method !== "POST") return new Response("Method Not Allowed", { status: 405 });

  const key = Netlify.env.get("STRIPE_SECRET_KEY");
  if (!key) return Response.json({ error: "card_unavailable" }, { status: 503 });

  const body = await req.json().catch(() => ({}));
  const byId = new Map(menu.items.map((i) => [i.id, i]));
  const lines = (Array.isArray(body.items) ? body.items : [])
    .map((x) => ({ item: byId.get(String(x.id)), qty: Math.min(20, Math.max(0, parseInt(x.qty, 10) || 0)) }))
    .filter((l) => l.item && l.qty > 0 && l.item.price > 0);
  if (!lines.length) return Response.json({ error: "empty" }, { status: 400 });

  const origin = new URL(req.url).origin;
  const p = new URLSearchParams();
  p.set("mode", "payment");
  p.set("locale", "ja");
  p.set("success_url", `${origin}/in-room.html?paid=1`);
  p.set("cancel_url", `${origin}/in-room.html?canceled=1`);
  p.set("metadata[guest]", String(body.guest || "").slice(0, 100));
  p.set("metadata[source]", "room902-in-room-bar");
  lines.forEach((l, i) => {
    p.set(`line_items[${i}][quantity]`, String(l.qty));
    p.set(`line_items[${i}][price_data][currency]`, "jpy");
    p.set(`line_items[${i}][price_data][unit_amount]`, String(l.item.price));
    p.set(`line_items[${i}][price_data][product_data][name]`, l.item.name);
  });

  const r = await fetch("https://api.stripe.com/v1/checkout/sessions", {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/x-www-form-urlencoded" },
    body: p,
  });
  const session = await r.json();
  if (!r.ok) return Response.json({ error: "stripe", detail: session?.error?.message }, { status: 502 });
  return Response.json({ url: session.url });
};

export const config = { path: "/api/minibar-checkout" };
