/*
  room902 — サイトの中身（ここを書き換えるだけで更新できます）
  ・events   … Gatherings の予定。date は "YYYY-MM-DD"。過ぎた日付は自動で表示されなくなります
  ・booked   … 宿泊を受けられない日（予約済み・貸切など）。カレンダーで取り消し線になります
  ・products … The Cellar の商品（s は日本語、s_en は英語の説明）
  ※ 以下はサンプルです
*/
window.R902 = {
  events: [
    { date: "2026-12-11", t: "Burgundy Evening",              h: "19:30–22:30", p: 15000, taken: 4, cap: 10 },
    { date: "2026-12-18", t: "Champagne before Christmas",    h: "20:00–23:00", p: 12000, taken: 2, cap: 10 },
    { date: "2027-01-14", t: "Whisky Night — Islay & Speyside", h: "20:00–23:00", p: 12000, taken: 0, cap: 10 }
  ],
  booked: ["2026-12-24", "2026-12-25"],
  products: [
    { n: "902 Private Cask — Single Malt",  s: "限定 24 本 · 700ml", s_en: "Limited to 24 bottles · 700ml",            p: 38000, c: "#2a2015" },
    { n: "Cellar Red — Night View Label",   s: "room902 オリジナルラベル", s_en: "room902 original label",       p: 9800,  c: "#2b1218" },
    { n: "Crystal Tumbler, Engraved 902",   s: "ペア · 刻印入り", s_en: "Pair · engraved",                p: 16500, c: "#1d2328" }
  ]
};
