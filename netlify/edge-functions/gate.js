// room902 — パスコードの入口（Netlify Edge Function）
// パスコードは Netlify の環境変数 SITE_PASSCODE に設定します（コードには書きません）。
// パスコードを変えると、それまでに入室した全員が自動的にログアウトされます。

const COOKIE = "r902_pass";
const DAYS = 30; // 一度入れば何日間有効か

async function tokenFor(pass) {
  const data = new TextEncoder().encode("room902:" + pass);
  const hash = await crypto.subtle.digest("SHA-256", data);
  return [...new Uint8Array(hash)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

function hasCookie(request, value) {
  const raw = request.headers.get("cookie") || "";
  return raw.split(/;\s*/).includes(`${COOKIE}=${value}`);
}

function gatePage(error) {
  const html = `<!DOCTYPE html>
<html lang="ja"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex,nofollow">
<title>902</title>
<link href="https://fonts.googleapis.com/css2?family=Tenor+Sans&display=swap" rel="stylesheet">
<style>
*{box-sizing:border-box;margin:0;padding:0}
html,body{height:100%;background:#000}
body{display:flex;align-items:center;justify-content:center;flex-direction:column}
.mark{margin-bottom:54px;font-family:"Tenor Sans",Arial,sans-serif;font-size:12px;letter-spacing:.6em;padding-left:.6em;color:#ffffff;animation:fade 2s both}
form{width:220px}
input{width:100%;background:none;border:0;border-bottom:1px solid #2a2a2a;outline:none;color:#d9d2c4;font-family:"Tenor Sans",Arial,sans-serif;font-size:18px;letter-spacing:.5em;text-align:center;padding:12px 0 12px .5em;transition:border-color .4s;animation:fade 1.6s .2s both}
input:focus{border-color:#6b5a38}
input::placeholder{color:#3a3a3a;font-size:10px;letter-spacing:.45em}
p{height:16px;margin-top:18px;font-family:"Tenor Sans",Arial,sans-serif;font-size:10px;letter-spacing:.3em;color:#7a6440;text-align:center}
@keyframes fade{from{opacity:0}to{opacity:1}}
@media(prefers-reduced-motion:reduce){input{animation:none}}
</style></head><body>
<div class="mark">ROOM 902</div>
<form method="POST" action="/__enter" autocomplete="off">
<input name="p" type="password" placeholder="PASSCODE" aria-label="Passcode" autocomplete="current-password" enterkeyhint="go" autofocus>
</form>
<p>${error ? "INCORRECT" : ""}</p>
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
  const token = await tokenFor(pass);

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
          "set-cookie": `${COOKIE}=${token}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${DAYS * 86400}`,
        },
      });
    }
    await new Promise((r) => setTimeout(r, 800)); // 総当たり対策の待ち時間
    return gatePage(true);
  }

  if (hasCookie(request, token)) return context.next();
  return gatePage(false);
};
