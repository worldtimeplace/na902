// NA 902 — 管理者ページ（/admin）
// 管理者パスワードは Netlify の環境変数 ADMIN_PASSCODE に設定します（コードには書きません）。
// 会員用のパスコード（SITE_PASSCODE）とは別のものにしてください。
// 30分操作がないと自動でログアウトします。
import crypto from "node:crypto";
import { getJSON, putJSON, del, listJSON, listKeys, newId, json, jstDay, clip } from "./lib/db.mjs";
import { ADMIN_UI } from "./lib/ui.mjs";

const COOKIE = "na902_admin";
const IDLE_MIN = 30;

const sign = (pass, ts) =>
  crypto.createHmac("sha256", pass).update(`na902-admin:${ts}`).digest("hex");
const issue = (pass) => {
  const ts = Math.floor(Date.now() / 1000);
  return `${COOKIE}=${ts}.${sign(pass, ts)}; Path=/admin; HttpOnly; Secure; SameSite=Strict`;
};
function valid(req, pass) {
  const hit = (req.headers.get("cookie") || "").split(/;\s*/).find((c) => c.startsWith(COOKIE + "="));
  if (!hit) return false;
  const [tsStr, sig] = hit.slice(COOKIE.length + 1).split(".");
  const ts = parseInt(tsStr, 10);
  if (!ts || !sig) return false;
  const age = Math.floor(Date.now() / 1000) - ts;
  if (age < 0 || age > IDLE_MIN * 60) return false;
  const good = sign(pass, ts);
  return sig.length === good.length && crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(good));
}

const html = (body, status = 200, extra = {}) =>
  new Response(body, {
    status,
    headers: {
      "content-type": "text/html; charset=utf-8", "cache-control": "no-store",
      "x-robots-tag": "noindex, nofollow", "x-frame-options": "DENY", ...extra,
    },
  });

function loginPage(error) {
  return html(`<!DOCTYPE html><html lang="ja"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow">
<title>NA 902 · Admin</title>
<link href="https://fonts.googleapis.com/css2?family=Tenor+Sans&display=swap" rel="stylesheet">
<style>*{box-sizing:border-box;margin:0;padding:0}html,body{height:100%;background:#000;color:#fff;font-family:'Tenor Sans',sans-serif}
body{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:34px}
.mk{font-size:22px;letter-spacing:.42em;padding-left:.42em}.sub{font-size:10px;letter-spacing:.5em;color:#8a8378;margin-top:-22px;padding-left:.5em}
form{display:flex;flex-direction:column;align-items:center;gap:18px}
input{background:transparent;border:0;border-bottom:1px solid #444;color:#fff;font:inherit;font-size:16px;letter-spacing:.3em;text-align:center;padding:10px 0;width:240px;outline:0}
input:focus{border-color:#8B7355}button{background:transparent;border:1px solid #555;color:#ddd;font:inherit;font-size:10px;letter-spacing:.4em;padding:12px 28px;cursor:pointer}
p{font-size:10px;letter-spacing:.3em;color:#b55;height:12px}</style></head><body>
<div class="mk">NA 902</div><div class="sub">ADMIN</div>
<form method="POST" action="/admin/login"><input name="p" type="password" autocomplete="current-password" autofocus aria-label="Password"><button>ENTER</button></form>
<p>${error ? "INCORRECT" : ""}</p></body></html>`, error ? 401 : 200);
}

// ---------- データ ----------
async function hitsSummary(days) {
  const today = new Date();
  const dayList = [];
  for (let i = days - 1; i >= 0; i--) dayList.push(jstDay(new Date(today.getTime() - i * 864e5)));
  const months = [...new Set(dayList.map((d) => d.slice(0, 7)))];
  const keys = (await Promise.all(months.map((m) => listKeys(`hits/${m}-`)))).flat();
  const inRange = new Set(dayList);
  const perDay = Object.fromEntries(dayList.map((d) => [d, { views: 0, s: new Set() }]));
  const byView = {}, lang = { ja: 0, en: 0 }, sessions = new Set();
  let mobile = 0, total = 0;
  for (const k of keys) {
    const [, d, rest] = k.split("/");
    if (!inRange.has(d)) continue;
    const [, v, l, m, s] = rest.split(".");
    total++;
    perDay[d].views++; perDay[d].s.add(s); sessions.add(d + s);
    byView[v] = (byView[v] || 0) + 1;
    lang[l] = (lang[l] || 0) + 1;
    if (m === "1") mobile++;
  }
  return {
    days: dayList.map((d) => ({ d, views: perDay[d].views, visits: perDay[d].s.size })),
    byView, lang, mobile, total, visits: sessions.size,
  };
}

const cleanBooking = (b, prev = {}) => ({
  ...prev,
  id: prev.id || newId(),
  created: prev.created || new Date().toISOString(),
  source: prev.source || "手動",
  status: ["new", "confirmed", "paid", "cancelled"].includes(b.status) ? b.status : prev.status || "new",
  items: (Array.isArray(b.items) ? b.items : prev.items || []).slice(0, 20).map((i) => ({
    kind: i.kind === "stay" ? "stay" : "event", title: clip(i.title, 120), date: clip(i.date, 10),
    end: clip(i.end, 10), nights: Number(i.nights) || 0, guests: Number(i.guests) || 1,
    price: Math.max(0, Number(i.price) || 0),
  })),
  payment: clip(b.payment ?? prev.payment, 40),
  customerId: clip(b.customerId ?? prev.customerId, 40),
  guest: b.guest ? Object.fromEntries(Object.entries(b.guest).slice(0, 30).map(([k, v]) => [clip(k, 40), clip(v, 1000)])) : prev.guest || {},
  notes: clip(b.notes ?? prev.notes, 4000),
  updated: new Date().toISOString(),
});

const cleanCustomer = (c, prev = {}) => ({
  ...prev,
  id: prev.id || newId(),
  created: prev.created || new Date().toISOString(),
  source: prev.source || "手動",
  name: clip(c.name, 80), kana: clip(c.kana, 80), email: clip(c.email, 200).trim().toLowerCase(),
  tel: clip(c.tel, 40), company: clip(c.company, 120), referrer: clip(c.referrer, 120),
  birthday: clip(c.birthday, 10), tags: (Array.isArray(c.tags) ? c.tags : []).slice(0, 12).map((t) => clip(t, 30)),
  notes: clip(c.notes, 4000), updated: new Date().toISOString(),
});

async function api(req, path) {
  const url = new URL(req.url);
  if (req.method !== "GET" && req.headers.get("x-na902") !== "1") return json({ ok: false }, 403);
  const body = req.method === "POST" ? await req.json().catch(() => ({})) : null;
  const id = url.searchParams.get("id") || body?.id;

  switch (`${req.method} ${path}`) {
    case "GET boot": {
      const [bookings, customers, settings] = await Promise.all([
        listJSON("bookings/"), listJSON("customers/"),
        getJSON("settings", { rent: 500000, target: 800000, targets: {} }),
      ]);
      return json({ bookings, customers, settings, today: jstDay() });
    }
    case "GET hits":
      return json(await hitsSummary(Math.min(90, Math.max(7, Number(url.searchParams.get("days")) || 30))));
    case "POST booking": {
      const prev = id ? await getJSON(`bookings/${id}`, {}) : {};
      const b = cleanBooking(body, prev);
      await putJSON(`bookings/${b.id}`, b);
      return json(b);
    }
    case "DELETE booking":
      await del(`bookings/${id}`); return json({ ok: true });
    case "POST customer": {
      const prev = id ? await getJSON(`customers/${id}`, {}) : {};
      const c = cleanCustomer(body, prev);
      await putJSON(`customers/${c.id}`, c);
      return json(c);
    }
    case "DELETE customer":
      await del(`customers/${id}`); return json({ ok: true });
    case "POST settings": {
      const targets = {};
      for (const [k, v] of Object.entries(body.targets || {})) if (/^\d{4}-\d{2}$/.test(k) && Number(v) >= 0) targets[k] = Number(v);
      const s = { rent: Math.max(0, Number(body.rent) || 0), target: Math.max(0, Number(body.target) || 0), targets };
      await putJSON("settings", s); return json(s);
    }
  }
  return json({ ok: false }, 404);
}

export default async (req) => {
  const pass = Netlify.env.get("ADMIN_PASSCODE");
  if (!pass) return html("ADMIN_PASSCODE is not set", 500);
  const url = new URL(req.url);
  const p = url.pathname.replace(/\/+$/, "");

  if (p === "/admin/logout")
    return new Response(null, { status: 303, headers: { location: "/admin", "set-cookie": `${COOKIE}=; Path=/admin; HttpOnly; Secure; SameSite=Strict; Max-Age=0` } });

  if (p === "/admin/login" && req.method === "POST") {
    const f = await req.formData();
    const given = String(f.get("p") || "");
    const ok = given.length === pass.length && crypto.timingSafeEqual(Buffer.from(given), Buffer.from(pass));
    if (ok) return new Response(null, { status: 303, headers: { location: "/admin", "set-cookie": issue(pass) } });
    await new Promise((r) => setTimeout(r, 1000)); // 総当たり対策
    return loginPage(true);
  }

  if (!valid(req, pass)) {
    if (p.startsWith("/admin/api/")) return json({ ok: false, auth: false }, 401);
    return loginPage(false);
  }

  const refresh = { "set-cookie": issue(pass) }; // 操作するたびに30分延長
  if (p.startsWith("/admin/api/")) {
    const res = await api(req, p.slice("/admin/api/".length));
    res.headers.append("set-cookie", refresh["set-cookie"]);
    return res;
  }
  return html(ADMIN_UI, 200, refresh);
};

export const config = { path: ["/admin", "/admin/*"] };
