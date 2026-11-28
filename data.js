/*
  room902 — サイトの中身（ここを書き換えるだけで更新できます）
  ・events   … Gatherings の予定。date は "YYYY-MM-DD"、t はイベント名、ja / en は内容の説明（1行）。過ぎた日付は自動で表示されなくなります
  ・booked   … 宿泊を受けられない日（予約済み・貸切など）。カレンダーで取り消し線になります
  ※ 以下はサンプルです
*/
window.R902 = {
  events: [
    { date: "2026-12-11", t: "Burgundy Evening", h: "19:30–22:30", p: 15000, taken: 4, cap: 10,
      ja: "ブルゴーニュの赤と白を、6種類ほど飲み比べます。", en: "Six or so reds and whites from Burgundy, side by side." },
    { date: "2026-12-18", t: "Champagne before Christmas", h: "20:00–23:00", p: 12000, taken: 2, cap: 10,
      ja: "クリスマスの前に、シャンパーニュを数種類。", en: "A few Champagnes, a week before Christmas." },
    { date: "2027-01-14", t: "Whisky Night", h: "20:00–23:00", p: 12000, taken: 0, cap: 10,
      ja: "アイラとスペイサイドのモルトを飲み比べ。", en: "Single malts from Islay and Speyside, compared." }
  ],
  booked: ["2026-12-24", "2026-12-25"]
};
