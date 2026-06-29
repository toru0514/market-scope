import { chromium, Page } from 'playwright';
import { MINNE_SELECTORS } from './selectors';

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

export const SCRAPE_TARGETS: ScrapeTarget[] = [
  // Layer 1 — 木製アクセサリー（Cloud9直接競合）
  { layer: 1, query: '木製 バングル', url: 'https://minne.com/search/item?q=%E6%9C%A8%E8%A3%BD+%E3%83%90%E3%83%B3%E3%82%B0%E3%83%AB&sort=popular' },
  { layer: 1, query: '木製 リング', url: 'https://minne.com/search/item?q=%E6%9C%A8%E8%A3%BD+%E3%83%AA%E3%83%B3%E3%82%B0&sort=popular' },
  { layer: 1, query: '木製 イヤーカフ', url: 'https://minne.com/search/item?q=%E6%9C%A8%E8%A3%BD+%E3%82%A4%E3%83%A4%E3%83%BC%E3%82%AB%E3%83%95&sort=popular' },
  { layer: 1, query: 'ウッド アクセサリー', url: 'https://minne.com/search/item?q=%E3%82%A6%E3%83%83%E3%83%89+%E3%82%A2%E3%82%AF%E3%82%BB%E3%82%B5%E3%83%AA%E3%83%BC&sort=popular' },
  // Layer 2 — アクセサリー全体
  { layer: 2, query: 'bracelet_all', url: 'https://minne.com/category/saleonly/accessories/bracelet' },
  { layer: 2, query: 'ring_all', url: 'https://minne.com/category/saleonly/accessories/ring' },
  { layer: 2, query: 'earcuff_all', url: 'https://minne.com/category/saleonly/accessories/ear-cuff' },
  // Layer 3 — 全体トレンド
  { layer: 3, query: 'ranking_all', url: 'https://minne.com/ranking/products' },
  { layer: 3, query: 'ranking_accessories', url: 'https://minne.com/ranking/products?category=accessories' },
];

function sleep(ms: number) {
  return new Promise((r) => setTimeout(r, ms));
}

async function scrapePage(
  page: Page,
  target: ScrapeTarget,
  onProgress?: (msg: string) => void
): Promise<ScrapedProduct[]> {
  onProgress?.(`アクセス中: ${target.query}`);
  await page.goto(target.url, { waitUntil: 'networkidle', timeout: 30000 });
  await sleep(3000);

  const products: ScrapedProduct[] = [];

  // カードセレクタを探す
  let cardSelector = '';
  for (const sel of MINNE_SELECTORS.itemCard) {
    const count = await page.locator(sel).count();
    if (count > 0) {
      cardSelector = sel;
      break;
    }
  }

  if (!cardSelector) {
    onProgress?.(`  ⚠️ 商品カードが見つかりません: ${target.query}`);
    return [];
  }

  const cards = page.locator(cardSelector);
  const total = Math.min(await cards.count(), 50);
  onProgress?.(`  ${total}件を取得中...`);

  for (let i = 0; i < total; i++) {
    const card = cards.nth(i);
    try {
      // タイトル
      let title = '';
      for (const sel of MINNE_SELECTORS.title) {
        const t = await card.locator(sel).first().textContent().catch(() => '');
        if (t?.trim()) {
          title = t.trim();
          break;
        }
      }
      if (!title) continue;

      // 価格
      let price: number | undefined;
      for (const sel of MINNE_SELECTORS.price) {
        const t = await card.locator(sel).first().textContent().catch(() => '');
        if (t) {
          price = parseInt(t.replace(/[^0-9]/g, '')) || undefined;
          break;
        }
      }

      // 販売者
      let seller_name: string | undefined;
      for (const sel of MINNE_SELECTORS.seller) {
        const t = await card.locator(sel).first().textContent().catch(() => '');
        if (t?.trim()) {
          seller_name = t.trim();
          break;
        }
      }

      // レビュー（"5.0(128)" 形式）
      let review_count: number | undefined;
      let review_score: number | undefined;
      for (const sel of MINNE_SELECTORS.reviewText) {
        const t = await card.locator(sel).first().textContent().catch(() => '');
        if (t) {
          const countMatch = t.match(/\((\d+)\+?\)/);
          const scoreMatch = t.match(/(\d+\.\d+)/);
          if (countMatch) review_count = parseInt(countMatch[1]);
          if (scoreMatch) review_score = parseFloat(scoreMatch[1]);
          if (review_count !== undefined) break;
        }
      }

      // 画像URL
      let image_url: string | undefined;
      for (const sel of MINNE_SELECTORS.imageUrl) {
        const el = card.locator(sel).first();
        const src =
          (await el.getAttribute('src').catch(() => null)) ||
          (await el.getAttribute('data-src').catch(() => null));
        if (src) {
          image_url = src;
          break;
        }
      }

      // 商品URL
      let item_url: string | undefined;
      for (const sel of MINNE_SELECTORS.itemLink) {
        const href = await card.locator(sel).first().getAttribute('href').catch(() => null);
        if (href) {
          item_url = href.startsWith('http') ? href : `https://minne.com${href}`;
          break;
        }
      }

      // フラグ
      const is_featured =
        (await card.locator(MINNE_SELECTORS.isFeatured.join(', ')).count().catch(() => 0)) > 0;
      const is_top_brand =
        (await card.locator(MINNE_SELECTORS.isTopBrand.join(', ')).count().catch(() => 0)) > 0;
      const has_free_shipping =
        (await card.locator(MINNE_SELECTORS.hasFreeShipping.join(', ')).count().catch(() => 0)) > 0;

      // タグ
      const tagEls = card.locator(MINNE_SELECTORS.tags.join(', '));
      const tagCount = await tagEls.count().catch(() => 0);
      const tags: string[] = [];
      for (let t = 0; t < Math.min(tagCount, 10); t++) {
        const tagText = await tagEls.nth(t).textContent().catch(() => '');
        if (tagText?.trim()) tags.push(tagText.trim());
      }

      products.push({
        source: 'minne',
        layer: target.layer,
        search_query: target.query,
        rank: i + 1,
        item_url,
        title,
        price,
        seller_name,
        review_count,
        review_score,
        tags,
        image_url,
        is_featured,
        is_top_brand,
        has_free_shipping,
      });
    } catch {
      // 1件の失敗で止めない
    }
    await sleep(50);
  }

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
