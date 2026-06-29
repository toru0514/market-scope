// minne のHTML構造変更に備えてセレクタを一箇所に集約
// 実際のHTML確認後に調整する

export const MINNE_SELECTORS = {
  // 商品カード（複数候補を配列で持つ）
  itemCard: [
    'li.item-card',
    '.gallery-item',
    'article[data-item-id]',
    'li[class*="item"]',
  ],
  title: ['.item-card__name', 'h3.name', '.gallery-item__name', '[class*="name"]'],
  price: ['.item-card__price', '.price', '[class*="price"]'],
  seller: ['.item-card__shop-name', '.shop-name', '[class*="seller"]', '[class*="shop"]'],
  reviewText: ['[class*="review"]', '.review-count', '[class*="rating"]'],
  imageUrl: ['img.item-card__image', 'img[class*="thumb"]', 'img'],
  itemLink: ['a.item-card__link', 'a[href*="/items/"]', 'a'],
  isFeatured: ['.label--feature', '[class*="featured"]', '.feature-badge'],
  isTopBrand: ['.label--top-brand', '[class*="top-brand"]', '.top-brand'],
  hasFreeShipping: ['.label--free-shipping', '[class*="free-ship"]'],
  tags: ['.item-card__tag', '[class*="tag"]', '.tag'],
};
