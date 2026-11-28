// NA 902 — 会員サイトから呼ばれる窓口
//   POST /api/t        … ページ閲覧の記録（どのページが見られているか）
//   POST /api/request  … 予約リクエストの保存（管理者ページに表示）
// どちらも会員パスコードの入口（gate）を通った人だけが呼べます。
import { putJSON, listJSON, newId, json, jstDay, clip } from "./lib/db.mjs";

const VIEWS = ["home", "gather", "stay", "pass", "guest", "thanks"];

async function track(req) {
  let b = {};
  try { b = JSON.parse(await req.text()); } catch (_) {}
  const v = VIEWS.includes(b.v) ? b.v : null;
  if (!v) return json({ ok: false }, 400);
  const ua = req.headers.get("user-agent") || "";
  const l = b.l === "en" ? "en" : "ja";
  const m = /Mobi|iPhone|Android/i.test(ua) ? 1 : 0;
  const s = String(b.s || "").replace(/[^a-z0-9]/gi, "").slice(0, 16) || "x";
  // 内容はすべてキー名に入れる（集計時に一件ずつ読み込まずに済むように）
  await putJSON(`hits/${jstDay()}/${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}.${v}.${l}.${m}.${s}`, 1);
  return json({ ok: true });
}

async function request(req) {
  let b;
  try { b = await req.json(); } catch (_) { return json({ ok: false }, 400); }
  if (b["bot-field"]) return json({ ok: true }); // ボット対策
  const g = b.guest || {};
  const email = clip(g.email, 200).trim().toLowerCase();
  if (!g.name || !email) return json({ ok: false }, 400);

  const items = (Array.isArray(b.items) ? b.items : []).slice(0, 20).map((i) => ({
    kind: i.kind === "stay" ? "stay" : "event",
    title: clip(i.title, 120),
    date: clip(i.date, 10),       // イベント日 または チェックイン日
    end: clip(i.end, 10),         // チェックアウト日（宿泊のみ）
    nights: Number(i.nights) || 0,
    guests: Number(i.guests) || 1,
    price: Math.max(0, Number(i.price) || 0),
  }));

  // 顧客台帳：メールアドレスで照合し、なければ新規登録
  const customers = await listJSON("customers/");
  let c = customers.find((x) => (x.email || "").toLowerCase() === email);
  const now = new Date().toISOString();
  if (!c) {
    c = { id: newId(), created: now, source: "サイト", tags: [], notes: "" };
  }
  // 既に登録済みのお客様は、管理者が直した情報を上書きしない（空欄だけ埋める）
  const fill = (k, v) => { if (!c[k] && v) c[k] = v; };
  c.email = email;
  fill("name", clip(g.name, 80)); fill("kana", clip(g.kana, 80));
  fill("tel", clip(g.tel, 40)); fill("referrer", clip(g.referrer, 120));
  c.updated = now;
  if (g.marketing) c.newsletter = true;
  await putJSON(`customers/${c.id}`, c);

  const id = newId();
  const booking = {
    id, created: now, status: "new", source: "サイト",
    items, total: items.reduce((a, i) => a + i.price, 0),
    payment: clip(b.payment, 40), lang: b.lang === "en" ? "en" : "ja",
    customerId: c.id,
    guest: Object.fromEntries(
      ["name", "kana", "name_roman", "email", "tel", "referrer", "address", "occupation",
       "companions", "nationality", "passport_no", "arrival", "allergies", "requests", "marketing"]
        .map((k) => [k, clip(g[k], 1000)])
    ),
    notes: "",
  };
  await putJSON(`bookings/${id}`, booking);
  return json({ ok: true, id });
}

export default async (req) => {
  const p = new URL(req.url).pathname;
  if (req.method !== "POST") return json({ ok: false }, 405);
  if (p === "/api/t") return track(req);
  if (p === "/api/request") return request(req);
  return json({ ok: false }, 404);
};

export const config = { path: ["/api/t", "/api/request"] };
