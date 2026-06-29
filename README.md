# 🌳 market-scope

minne の市場調査・競合分析アプリ。
ボタンを押したら Playwright でスクレイピング → Supabase 保存 → その場で結果表示。
Gemini Flash で上位商品をAI分析する。

## スタック

- Next.js (App Router) + TypeScript + Tailwind CSS v4
- Supabase（既存プロジェクト相乗り。テーブル prefix = `ms_`）
- Playwright（Chromium / ヘッドレス）
- Gemini Flash（`@google/generative-ai`）
- recharts（価格×レビュー散布図）

## セットアップ

### 1. 依存インストール

```bash
npm install
npx playwright install chromium
```

### 2. 環境変数

`.env.example` をコピーして `.env.local` を作り、値を埋める。

```bash
cp .env.example .env.local
```

| 変数 | 用途 |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase プロジェクトURL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | anon key |
| `SUPABASE_SERVICE_ROLE_KEY` | スクレイパーの insert / 分析に使用（サーバー専用） |
| `GEMINI_API_KEY` | Gemini Flash |

### 3. テーブル作成

`supabase/migrations/0001_market_scope.sql` を Supabase の SQL Editor で実行する。
`ms_products` / `ms_analyses` / `ms_notes` の3テーブルが作られる。

### 4. 起動

```bash
npm run dev
```

http://localhost:3000 を開く。

## 使い方

1. 実行パネルで Layer1〜3 をチェックして「🔍 スクレイピング実行」。SSEでログが流れる。
2. 終わったら「🤖 AI分析実行」で選択中Layerをまとめて分析。
3. タブ（L1/L2/L3）で最新バッチの分析・散布図・キーワード・商品テーブルを確認。
4. 「メモ」タブで知見を記録。

## スクレイピング対象

- **Layer 1** 木製アクセサリー（バングル/リング/イヤーカフ/ウッドアクセサリー）— Cloud9直接競合
- **Layer 2** アクセサリーカテゴリ全体（bracelet/ring/ear-cuff）
- **Layer 3** ランキング（総合/アクセサリー）

リクエスト間隔3〜5秒、1ターゲット最大50件、Cookie/ストレージなし（シークレット相当）、画像はURLのみ保存。

## セレクタ調整

minne のHTMLは変わるため、初回は取得0件のことがある。
セレクタは `src/lib/scraper/selectors.ts` に集約してある。
デバッグスクリプトで各候補のヒット数とカードHTMLを確認して調整する。

```bash
npx tsx scripts/debug-selectors.ts
# 任意URLを指定する場合
npx tsx scripts/debug-selectors.ts "https://minne.com/search/item?q=..."
```

## ディレクトリ

```
src/
├── app/
│   ├── page.tsx                          # ダッシュボード
│   └── api/market-scope/
│       ├── scrape/route.ts               # POST: スクレイピング(SSE)
│       ├── analyze/route.ts              # POST: Gemini分析 / GET: 履歴
│       ├── products/route.ts             # GET: 商品一覧
│       └── notes/route.ts                # GET/POST: 知見メモ
├── components/                           # UI（ScrapePanel/ProductTable/...）
└── lib/
    ├── scraper/{minne,selectors}.ts
    ├── analyzer/gemini.ts
    ├── supabase.ts
    └── types.ts
```

## 注意

- 自社分析のみに利用。
- スクレイピングは手動実行（やりたい時だけ）。
- Vercel等のサーバーレスではPlaywrightのChromiumが動かないことがあるため、ローカルMac実行を想定。
