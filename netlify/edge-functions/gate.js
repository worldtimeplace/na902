// room902 — パスコードの入口（Netlify Edge Function）
// パスコードは Netlify の環境変数 SITE_PASSCODE に設定します（コードには書きません）。
// パスコードを変えると、それまでに入室した全員が自動的にログアウトされます。
// ブラウザを閉じるか、15分操作がないと、もう一度パスコードが必要になります。

const COOKIE = "r902_pass";
const IDLE_MIN = 15; // 何もしないまま、この分数が過ぎたら再びパスコードを求める

// ブラウザを閉じると消える「セッションCookie」に、最後に操作した時刻と署名を入れる
async function sign(pass, ts) {
  const data = new TextEncoder().encode(`room902:${pass}:${ts}`);
  const hash = await crypto.subtle.digest("SHA-256", data);
  return [...new Uint8Array(hash)].map((b) => b.toString(16).padStart(2, "0")).join("");
}
async function issue(pass) {
  const ts = Math.floor(Date.now() / 1000);
  return `${COOKIE}=${ts}.${await sign(pass, ts)}; Path=/; HttpOnly; Secure; SameSite=Lax`;
}
async function valid(request, pass) {
  const raw = request.headers.get("cookie") || "";
  const hit = raw.split(/;\s*/).find((c) => c.startsWith(`${COOKIE}=`));
  if (!hit) return false;
  const [tsStr, sig] = hit.slice(COOKIE.length + 1).split(".");
  const ts = parseInt(tsStr, 10);
  if (!ts || !sig) return false;
  const age = Math.floor(Date.now() / 1000) - ts;
  if (age < 0 || age > IDLE_MIN * 60) return false;
  return sig === (await sign(pass, ts));
}

function gatePage(error) {
  const html = `<!DOCTYPE html>
<html lang="ja"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex,nofollow">
<title>NA 902</title>
<meta property="og:type" content="website">
<meta property="og:site_name" content="NA 902">
<meta property="og:title" content="NA 902">
<meta property="og:description" content="Nishi-Azabu, Tokyo — by invitation only">
<meta property="og:image" content="https://na902.com/og.jpg">
<meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">
<meta property="og:url" content="https://na902.com/">
<meta name="twitter:card" content="summary_large_image">
<meta name="description" content="Nishi-Azabu, Tokyo — by invitation only">
<link href="https://fonts.googleapis.com/css2?family=Tenor+Sans&display=swap" rel="stylesheet">
<style>
*{box-sizing:border-box;margin:0;padding:0}
html,body{height:100%;background:#000}
body{display:flex;align-items:center;justify-content:center;flex-direction:column}
.mark{display:flex;justify-content:center;margin-bottom:54px;padding-left:.55em;font-family:"Tenor Sans",Arial,sans-serif;font-size:12px;color:#fff;white-space:nowrap;animation:fade 1.6s .2s both}
.mark span{display:inline-block;letter-spacing:.55em}
.mark .x{overflow:hidden;max-width:2.2em;animation:fold 1.4s cubic-bezier(.65,0,.25,1) 2.2s forwards}
@keyframes fold{0%{opacity:1;max-width:2.2em}35%{opacity:0}100%{opacity:0;max-width:0;letter-spacing:0}}
form{animation:fade 1.2s 3.7s both}
.again .mark,.again form{animation:none}.again .mark .x{animation:none;opacity:0;max-width:0;letter-spacing:0}
form{width:220px;margin:0 auto}
input{width:100%;background:none;border:0;border-bottom:1px solid #2a2a2a;outline:none;color:#d9d2c4;font-family:"Tenor Sans",Arial,sans-serif;font-size:18px;letter-spacing:.5em;text-align:center;padding:12px 0 12px .5em;transition:border-color .4s}
input:focus{border-color:#6b5a38}
input::placeholder{color:#3a3a3a;font-size:10px;letter-spacing:.45em}
p{height:16px;margin-top:18px;font-family:"Tenor Sans",Arial,sans-serif;font-size:10px;letter-spacing:.3em;color:#7a6440;text-align:center}
@keyframes fade{from{opacity:0}to{opacity:1}}
body.leaving .mark,body.leaving form,body.leaving p{opacity:0;transition:opacity .7s ease}
@media(prefers-reduced-motion:reduce){.mark,form,.mark .x{animation:none}.mark .x{opacity:0;max-width:0;letter-spacing:0}}
</style></head><body class="${error ? "again" : ""}">
<div class="mark" aria-label="NA 902"><span>N</span><span class="x">I</span><span class="x">S</span><span class="x">H</span><span class="x">I</span><span class="x">&nbsp;</span><span>A</span><span class="x">Z</span><span class="x">A</span><span class="x">B</span><span class="x">U</span><span>&nbsp;</span><span>9</span><span>0</span><span>2</span></div>
<form method="POST" action="/__enter" autocomplete="off">
<input name="p" type="password" placeholder="PASSCODE" aria-label="Passcode" autocomplete="current-password" enterkeyhint="go" autofocus>
</form>
<p>${error ? "INCORRECT" : ""}</p>
<script>document.querySelector("form").addEventListener("submit",function(e){var f=this;if(!f.p.value)return;e.preventDefault();document.body.classList.add("leaving");setTimeout(function(){f.submit()},700)});</script>
</body></html>`;
  return new Response(html, {
    status: error ? 401 : 200,
    headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store", "x-robots-tag": "noindex" },
  });
}

export default async (request, context) => {
  const pass = Netlify.env.get("SITE_PASSCODE");
  if (!pass) return new Response("SITE_PASSCODE is not set", { status: 500 });

  const url = new URL(request.url);

  // リンクを共有したときのプレビュー画像は、パスコードなしで見せる
  if (url.pathname === "/og.jpg") return context.next();

  // 管理者ページは、別の管理者パスワードで守る（netlify/functions/admin.mjs）
  if (url.pathname === "/admin" || url.pathname.startsWith("/admin/")) return context.next();

  if (url.pathname === "/__exit") {
    return new Response(null, {
      status: 303,
      headers: { location: "/", "set-cookie": `${COOKIE}=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0` },
    });
  }

  if (url.pathname === "/__enter" && request.method === "POST") {
    const form = await request.formData();
    if (String(form.get("p") || "").trim() === pass) {
      return new Response(null, {
        status: 303,
        headers: {
          location: "/",
          "set-cookie": await issue(pass),
        },
      });
    }
    await new Promise((r) => setTimeout(r, 800)); // 総当たり対策の待ち時間
    return gatePage(true);
  }

  if (await valid(request, pass)) {
    const res = await context.next();
    const out = new Response(res.body, res);
    out.headers.append("set-cookie", await issue(pass)); // 操作するたびに15分を延長
    out.headers.set("cache-control", "private, no-store");
    return out;
  }
  return gatePage(false);
};
