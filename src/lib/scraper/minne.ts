import { chromium, Page } from 'playwright';

export interface ScrapedProduct {
  source: 'minne';
  layer: number;
  search_query: string;
  rank: number;
  item_url?: string;
  title: string;
  price?: number;
  seller_name?: string;
  review_count?: number;
  review_score?: number;
  tags: string[];
  image_url?: string;
  is_featured: boolean;
  is_top_brand: boolean;
  has_free_shipping: boolean;
}

export type ScrapeTarget = {
  layer: number;
  query: string;
  url: string;
};

// 検索ページは 2026-06 時点で /category/saleonly?q=...&search_type=normal に変更されている。
function searchUrl(q: string): string {
  return `https://minne.com/category/saleonly?q=${encodeURIComponent(q)}&search_type=normal&sort=popularity`;
}

export const SCRAPE_TARGETS: ScrapeTarget[] = [
  // Layer 1 — 木製アクセサリー（Cloud9直接競合）
  { layer: 1, query: '木製 バングル', url: searchUrl('木製 バングル') },
  { layer: 1, query: '木製 リング', url: searchUrl('木製 リング') },
  { layer: 1, query: '木製 イヤーカフ', url: searchUrl('木製 イヤーカフ') },
  { layer: 1, query: 'ウッド アクセサリー', url: searchUrl('ウッド アクセサリー') },
  // Layer 2 — アクセサリーカテゴリ全体
  { layer: 2, query: 'bracelet_all', url: 'https://minne.com/category/saleonly/accessories/bracelet' },
  { layer: 2, query: 'ring_all', url: 'https://minne.com/category/saleonly/accessories/ring' },
  { layer: 2, query: 'earcuff_all', url: 'https://minne.com/category/saleonly/accessories/ear-cuff' },
  // Layer 3 — 全体トレンド（ランキング）
  { layer: 3, query: 'ranking_all', url: 'https://minne.com/ranking/products' },
  { layer: 3, query: 'ranking_accessories', url: 'https://minne.com/ranking/products?category=accessories' },
];

function sleep(ms: number) {
  return new Promise((r) => setTimeout(r, ms));
}

// ページ内で実行される抽出関数。モダン/レガシー両レイアウトに対応。
// （Playwright の evaluate に渡すため、外部変数を参照しない自己完結の関数にする）
type RawProduct = Omit<ScrapedProduct, 'source' | 'layer' | 'search_query'>;

function extractInPage(limit: number): RawProduct[] {
  const toInt = (s: string | null | undefined): number | undefined => {
    if (!s) return undefined;
    const n = parseInt(s.replace(/[^0-9]/g, ''), 10);
    return Number.isNaN(n) ? undefined : n;
  };
  const abs = (href: string | null): string | undefined => {
    if (!href) return undefined;
    const clean = href.split('?')[0];
    return clean.startsWith('http') ? clean : `https://minne.com${clean}`;
  };

  const results: RawProduct[] = [];

  // --- モダンレイアウト（検索・カテゴリ） ---
  const modernCards = Array.from(
    document.querySelectorAll('a[class*="MinneProductCard_grid"]')
  );
  if (modernCards.length > 0) {
    const cards = modernCards.slice(0, limit);
    cards.forEach((card, i) => {
      const q = (sel: string) => card.querySelector(sel);
      const title = q('[class*="product-title-text"]')?.textContent?.trim() || '';
      if (!title) return;

      const priceEl =
        q('[class*="product-price-tag"]') || q('[class*="product-price"]');
      const price = toInt(priceEl?.textContent);

      const seller = q('[class*="creator-nickname"]')?.textContent?.trim() || undefined;

      const reviewEl = q('[class*="reviews-count"]');
      const review_count = reviewEl
        ? toInt(reviewEl.textContent?.match(/\((\d+)\+?\)/)?.[1])
        : undefined;

      // 星評価は img の alt から取得: "作家・ブランドのレビュー 星4.5"
      let review_score: number | undefined;
      const starAlt = (q('img[alt*="星"]') as HTMLImageElement | null)?.getAttribute('alt') || '';
      const scoreMatch = starAlt.match(/星\s*(\d+(?:\.\d+)?)/);
      if (scoreMatch) review_score = parseFloat(scoreMatch[1]);

      // 画像（data:svg のプレースホルダを除外し http のものを採用）
      const imgs = Array.from(card.querySelectorAll('img')) as HTMLImageElement[];
      const image_url =
        imgs.map((im) => im.getAttribute('src')).find((s) => s && s.startsWith('http')) ||
        undefined;

      // ラベル類
      const shipText = q('[class*="product-price-shipping"]')?.textContent?.trim() || '';
      const has_free_shipping = shipText === '送料無料';
      const brandText = q('[class*="brand-badge"]')?.textContent?.trim() || '';
      const is_top_brand = brandText.includes('トップブランド');
      const labelText = q('[class*="product-card-label"]')?.textContent?.trim() || '';
      const is_featured = labelText.includes('特集') || labelText.includes('注目');

      results.push({
        rank: i + 1,
        item_url: abs(card.getAttribute('href')),
        title,
        price,
        seller_name: seller,
        review_count,
        review_score,
        tags: [],
        image_url,
        is_featured,
        is_top_brand,
        has_free_shipping,
      });
    });
    return results;
  }

  // --- レガシーレイアウト（ランキング） ---
  const legacyCards = Array.from(document.querySelectorAll('li.c-cardList__item')).slice(0, limit);
  legacyCards.forEach((card, i) => {
    const link = card.querySelector('a[data-product-id]') as HTMLAnchorElement | null;
    const title =
      link?.getAttribute('data-product-name') ||
      card.querySelector('.c-card__productName')?.textContent?.trim() ||
      '';
    if (!title) return;

    const price =
      toInt(link?.getAttribute('data-product-price')) ||
      toInt(card.querySelector('.c-card__productPrice')?.textContent);

    const seller =
      card.querySelector('.c-card__productCreator')?.textContent?.trim() ||
      (card.querySelector('.c-card__productCreator img') as HTMLImageElement | null)?.getAttribute('alt') ||
      undefined;

    const rankText = card.querySelector('.c-card__mediaRank')?.textContent?.trim();
    const rank = toInt(link?.getAttribute('data-position')) || toInt(rankText) || i + 1;

    // サムネは data-bg の background-image
    const bg = card.querySelector('[data-bg]')?.getAttribute('data-bg') || undefined;
    const image_url = bg ? (bg.startsWith('http') ? bg : `https:${bg}`) : undefined;

    // カテゴリをタグとして利用
    const category = link?.getAttribute('data-product-category') || '';
    const tags = category ? category.split('/').map((s) => s.trim()).filter(Boolean) : [];

    const reviewText = card.querySelector('.c-card__productReview')?.textContent || '';
    const review_count = toInt(reviewText.match(/\((\d+)\+?\)/)?.[1]);
    const scoreMatch = reviewText.match(/(\d+\.\d+)/);
    const review_score = scoreMatch ? parseFloat(scoreMatch[1]) : undefined;

    results.push({
      rank,
      item_url: abs(link?.getAttribute('href') ?? null),
      title,
      price,
      seller_name: seller,
      review_count,
      review_score,
      tags,
      image_url,
      is_featured: false,
      is_top_brand: false,
      has_free_shipping: false,
    });
  });
  return results;
}

async function scrapePage(
  page: Page,
  target: ScrapeTarget,
  onProgress?: (msg: string) => void
): Promise<ScrapedProduct[]> {
  onProgress?.(`アクセス中: ${target.query}`);
  await page.goto(target.url, { waitUntil: 'domcontentloaded', timeout: 30000 });

  // 商品カード（モダン or レガシー）の出現を待つ
  await page
    .waitForSelector('a[class*="MinneProductCard_grid"], li.c-cardList__item', { timeout: 15000 })
    .catch(() => null);
  await sleep(2000);

  // 遅延読み込み対策で軽くスクロール（文字列evaluateにしてバンドラのname-wrapを回避）
  await page.evaluate('window.scrollTo(0, document.body.scrollHeight)').catch(() => {});
  await sleep(1000);

  // tsx/esbuild や一部バンドラは関数に __name() 呼び出しを注入する。
  // page.evaluate に関数を渡すとブラウザ側に __name が無く ReferenceError になるため、
  // 文字列evaluateで恒等関数のシムを先に定義しておく。
  await page
    .evaluate('globalThis.__name = globalThis.__name || ((f) => f)')
    .catch(() => {});

  const raws = await page.evaluate(extractInPage, 50).catch(() => [] as RawProduct[]);

  if (raws.length === 0) {
    onProgress?.(`  ⚠️ 商品カードが見つかりません: ${target.query}`);
    return [];
  }

  const products: ScrapedProduct[] = raws.map((r) => ({
    source: 'minne',
    layer: target.layer,
    search_query: target.query,
    ...r,
  }));

  onProgress?.(`  ✅ ${products.length}件取得完了`);
  return products;
}

export async function runScraper(
  layers: number[],
  onProgress?: (msg: string) => void
): Promise<ScrapedProduct[]> {
  const targets = SCRAPE_TARGETS.filter((t) => layers.includes(t.layer));
  const browser = await chromium.launch({ headless: true });

  // シークレット相当: Cookie・ストレージなし
  const context = await browser.newContext({
    storageState: undefined,
    userAgent:
      'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
    locale: 'ja-JP',
  });
  const page = await context.newPage();

  const allProducts: ScrapedProduct[] = [];

  for (const target of targets) {
    try {
      const products = await scrapePage(page, target, onProgress);
      allProducts.push(...products);
    } catch (e) {
      onProgress?.(`  ❌ エラー: ${target.query} - ${e}`);
    }
    // ターゲット間の待機（3〜5秒）
    await sleep(3000 + Math.random() * 2000);
  }

  await browser.close();
  return allProducts;
}
