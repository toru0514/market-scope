-- market-scope テーブル定義（既存プロジェクトに相乗り。prefix = ms_）
-- Supabase SQL Editor で実行してください。

-- 商品データ
create table if not exists ms_products (
  id               uuid primary key default gen_random_uuid(),
  scraped_at       timestamptz not null default now(),
  source           text not null default 'minne',
  layer            int not null,           -- 1=木製, 2=カテゴリ全体, 3=ランキング
  search_query     text,                   -- 検索クエリ or カテゴリ名
  rank             int,                    -- ページ内順位
  item_url         text,
  title            text not null,
  price            int,
  seller_name      text,
  review_count     int,
  review_score     numeric(3,1),
  tags             text[],
  image_url        text,                   -- サムネURLのみ（バイナリなし）
  is_featured      boolean default false,
  is_top_brand     boolean default false,
  has_free_shipping boolean default false
);

-- AI分析結果
create table if not exists ms_analyses (
  id            uuid primary key default gen_random_uuid(),
  created_at    timestamptz not null default now(),
  analysis_type text not null,  -- 'wood_accessories' | 'category_trend' | 'ranking'
  target_layer  int,
  product_count int,
  summary_json  jsonb,          -- Gemini構造化出力
  raw_response  text
);

-- 手動メモ（知見蓄積）
create table if not exists ms_notes (
  id         uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  category   text,   -- 'pricing'|'title'|'photo'|'trend'|'other'
  content    text not null,
  source_url text,
  tags       text[]
);

create index if not exists ms_products_scraped_at_idx on ms_products (scraped_at desc);
create index if not exists ms_products_layer_query_idx on ms_products (layer, search_query);
create index if not exists ms_products_featured_idx on ms_products (is_featured);
