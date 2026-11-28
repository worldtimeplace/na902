# room902 — 会員制サイト

西麻布 room902 の招待制サイトです。Netlify で公開します。

## 仕組み

| 役割 | 方法 |
| --- | --- |
| 入口のパスコード | Netlify Edge Function（`netlify/edge-functions/gate.js`）。パスコードは環境変数 `SITE_PASSCODE` に設定し、コードには書かない |
| 予約リクエスト・個人情報 | Netlify Forms（フォーム名 `request`）。送信内容は Netlify の管理画面に届き、メール通知も設定できる |
| カード決済 | 予約確定後に Stripe の決済リンクを個別に送る（サイト上ではカード情報を扱わない） |
| 銀行振込 | 予約確定のご連絡で振込先を伝える |
| イベント・休館日 | `data.js` を書き換えるだけで更新できる |

## 公開の手順

1. GitHub にこのフォルダを置く（非公開リポジトリ `room902`）
2. Netlify →「Add new site」→「Import an existing project」→ GitHub の `room902` を選ぶ（ビルド設定は空のままでよい）
3. Netlify →「Site configuration」→「Environment variables」で `SITE_PASSCODE` を追加する
   - 8文字以上をおすすめします（例：英字と数字の組み合わせ）
   - 変えると、それまでに入室した全員が自動的にログアウトされます
4. 「Deploys」から再デプロイする（環境変数を反映させるため）
5. 「Forms」でフォームの受付を有効にし、「Form notifications」で通知先のメールアドレスを追加する
6. 「Domain management」でドメインを取得、または接続する
7. 自分で一度、入室→予約リクエスト送信までを試し、Forms に届くことを確認する

## 公開前に埋めるところ

- `index.html` の「個人情報の取り扱いについて」7. お問い合わせ窓口：事業者名・所在地・連絡先、制定日
- `data.js`：実際のイベント日程、休館日（今はサンプル）

## 更新のしかた


- イベントを追加：`data.js` の `events` に1行足す（過ぎた日付は自動で消える）
- 宿泊を止める日：`data.js` の `booked` に日付を足す
- 変更を GitHub に保存すると、Netlify が自動で反映する

## 一時的に外しているもの

お酒の販売許可が取れるまで、The Cellar（物販）と In-Room Bar（冷蔵庫の注文・決済）は外しています。コードは Git の履歴に残っているので、許可が取れたら戻せます。

## 管理者ページ（na902.com/admin）

予約・売上・目標・アクセス・顧客台帳を見られる、運営者だけのページです。

- 入るには **管理者パスワード** が必要です。Netlify の「Site configuration → Environment variables」に
  **Key：`ADMIN_PASSCODE`** で設定します（会員用の `SITE_PASSCODE` とは別のものにしてください）。
- 30分操作がないと自動でログアウトします。パスワードを変えると全員がログアウトされます。
- 予約・顧客・アクセス記録は Netlify Blobs（このサイト専用の非公開ストレージ）に保存され、GitHub には入りません。
- 会員サイトからの予約リクエストは、これまでどおり Netlify Forms にも届きます（メール通知用）。
- 管理画面のデザインを直すときは `src/admin-ui.html` を編集し、`node scripts/build-admin.mjs` を実行します。
