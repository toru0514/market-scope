// minne のHTML構造に合わせたセレクタ定義。
// 2026-06 時点で minne には 2 種類のレイアウトが混在する。
//
//  1) モダン (Next.js / CSS Modules) … 検索ページ・カテゴリページ (Layer1, Layer2)
//     クラス名は `MinneProductCard_xxx__<hash>` 形式。ハッシュはビルド毎に変わるため
//     `[class*="MinneProductCard_xxx"]` の前方一致で取得する。
//
//  2) レガシー (BEM) … ランキングページ (Layer3)
//     クラス名は `c-card__xxx` 形式で安定。リンクに `data-product-*` 属性を持つ。
//
// 実HTMLは scripts/debug-selectors.ts で再確認できる。

export const MINNE_SELECTORS = {
  // --- モダンレイアウト（検索・カテゴリ） ---
  modern: {
    card: 'a[class*="MinneProductCard_grid"]',
    title: '[class*="product-title-text"]',
    price: '[class*="product-price-tag"]',
    priceFallback: '[class*="product-price"]',
    seller: '[class*="creator-nickname"]',
    reviewCount: '[class*="reviews-count"]', // 例: "(286)"
    ratingStar: 'img[alt*="星"]', // alt="作家・ブランドのレビュー 星4.5"
    shipping: '[class*="product-price-shipping"]', // 例: "送料無料" / "3,000円以上で送料無料"
    brandBadge: '[class*="brand-badge"]', // "トップブランド"
    label: '[class*="product-card-label"]', // 特集ラベル等
    image: 'img[src*="image.minne.com"]',
  },

  // --- レガシーレイアウト（ランキング） ---
  legacy: {
    card: 'li.c-cardList__item',
    link: 'a[data-product-id]',
    rank: '.c-card__mediaRank',
    name: '.c-card__productName',
    price: '.c-card__productPrice',
    creator: '.c-card__productCreator',
    review: '.c-card__productReview',
    mediaBg: '[data-bg]', // background-image でサムネを持つ
  },
};
