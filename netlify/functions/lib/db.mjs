// NA 902 — データの保存場所（Netlify Blobs）
// 予約・顧客・アクセス記録・目標値は、このサイト専用の非公開ストレージに保存されます。
// GitHub のリポジトリには一切入りません。
import { getStore } from "@netlify/blobs";

export function db() {
  if (globalThis.__NA902_STORE) return globalThis.__NA902_STORE; // ローカル試験用
  return getStore({ name: "na902", consistency: "strong" });
}

export async function getJSON(key, fallback = null) {
  const v = await db().get(key, { type: "json" });
  return v ?? fallback;
}
export const putJSON = (key, val) => db().setJSON(key, val);
export const del = (key) => db().delete(key);

export async function listKeys(prefix) {
  const { blobs } = await db().list({ prefix });
  return blobs.map((b) => b.key);
}
export async function listJSON(prefix) {
  const keys = await listKeys(prefix);
  const out = await Promise.all(keys.map((k) => getJSON(k)));
  return out.filter(Boolean);
}

export const newId = () =>
  Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

export const json = (data, status = 200, headers = {}) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", ...headers },
  });

// 日本時間の日付 "YYYY-MM-DD"
export const jstDay = (d = new Date()) =>
  new Date(d.getTime() + 9 * 3600e3).toISOString().slice(0, 10);

const clip = (v, n = 500) => String(v ?? "").slice(0, n);
export { clip };
