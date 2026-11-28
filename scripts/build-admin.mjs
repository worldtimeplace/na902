// src/admin-ui.html を、管理者ページの関数が読み込める形（lib/ui.mjs）に書き出す
// 管理画面を直したら：node scripts/build-admin.mjs
import { readFileSync, writeFileSync } from "node:fs";
const html = readFileSync(new URL("../src/admin-ui.html", import.meta.url), "utf8");
writeFileSync(new URL("../netlify/functions/lib/ui.mjs", import.meta.url),
  "// 自動生成ファイル（編集は src/admin-ui.html で）\nexport const ADMIN_UI = " + JSON.stringify(html) + ";\n");
console.log("ok", html.length);
