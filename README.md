# room902 — 会員制サイト

西麻布 room902 の招待制サイトです。Netlify で公開します。

## 仕組み

| 役割 | 方法 |
| --- | --- |
| 入口のパスコード | Netlify Edge Function（`netlify/edge-functions/gate.js`）。パスコードは環境変数 `SITE_PASSCODE` に設定し、コードには書かない |
| 予約リクエスト・個人情報 | Netlify Forms（フォーム名 `request`）。送信内容は Netlify の管理画面に届き、メール通知も設定できる |
| カード決済 | 予約確定後に Stripe の決済リンクを個別に送る（サイト上ではカード情報を扱わない） |
| 銀行振込 | 予約確定のご連絡で振込先を伝える |
| 部屋の冷蔵庫メニュー（In-Room Bar） | `in-room.html`。メニューと価格は `minibar.json`。注文は Netlify Forms（フォーム名 `minibar`）に記録され、カード決済は Stripe Checkout（`netlify/functions/minibar-checkout.js`、価格はサーバー側で計算）|
| イベント・休館日・商品 | `data.js` を書き換えるだけで更新できる |

## 公開の手順

1. GitHub にこのフォルダを置く（非公開リポジトリ `room902`）
2. Netlify →「Add new site」→「Import an existing project」→ GitHub の `room902` を選ぶ（ビルド設定は空のままでよい）
3. Netlify →「Site configuration」→「Environment variables」で `SITE_PASSCODE` を追加する
   - 8文字以上をおすすめします（例：英字と数字の組み合わせ）
   - 変えると、それまでに入室した全員が自動的にログアウトされます
   - In-Room Bar でカード決済を使う場合は `STRIPE_SECRET_KEY`（Stripe のシークレットキー）も追加する
4. 「Deploys」から再デプロイする（環境変数を反映させるため）
5. 「Forms」でフォームの受付を有効にし、「Form notifications」で通知先のメールアドレスを追加する
6. 「Domain management」でドメインを取得、または接続する
7. 自分で一度、入室→予約リクエスト送信までを試し、Forms に届くことを確認する

## 公開前に埋めるところ

- `index.html` の「個人情報の取り扱いについて」7. お問い合わせ窓口：事業者名・所在地・連絡先、制定日
- `data.js`：実際のイベント日程、休館日、商品（今はサンプル）

## 更新のしかた

- 冷蔵庫のメニューや価格を変える：`minibar.json` を書き換える（`id` は変えない、価格は税込の円、0 は無料）
- 部屋のタブレットやQRコードは `https://（ドメイン）/in-room.html` を開くようにする

- イベントを追加：`data.js` の `events` に1行足す（過ぎた日付は自動で消える）
- 宿泊を止める日：`data.js` の `booked` に日付を足す
- 変更を GitHub に保存すると、Netlify が自動で反映する
