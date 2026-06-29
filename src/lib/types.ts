export interface MsProduct {
  id: string;
  scraped_at: string;
  source: string;
  layer: number;
  search_query: string | null;
  rank: number | null;
  item_url: string | null;
  title: string;
  price: number | null;
  seller_name: string | null;
  review_count: number | null;
  review_score: number | null;
  tags: string[] | null;
  image_url: string | null;
  is_featured: boolean | null;
  is_top_brand: boolean | null;
  has_free_shipping: boolean | null;
}

export interface MsAnalysis {
  id: string;
  created_at: string;
  analysis_type: string;
  target_layer: number | null;
  product_count: number | null;
  summary_json: {
    title_patterns?: string[];
    price_insight?: string;
    feature_insight?: string;
    market_scale?: string;
    action_items?: string[];
    summary?: string;
    raw?: string;
  } | null;
  raw_response: string | null;
}

export interface MsNote {
  id: string;
  created_at: string;
  category: string | null;
  content: string;
  source_url: string | null;
  tags: string[] | null;
}

export const NOTE_CATEGORIES = ['pricing', 'title', 'photo', 'trend', 'other'] as const;
