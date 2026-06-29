import { GoogleGenerativeAI } from '@google/generative-ai';

export interface ProductForAnalysis {
  rank: number | null;
  title: string;
  price: number | null;
  review_count: number | null;
  review_score: number | null;
  is_featured: boolean | null;
  is_top_brand: boolean | null;
  has_free_shipping: boolean | null;
}

export interface AnalysisResult {
  title_patterns: string[];
  price_insight: string;
  feature_insight: string;
  market_scale: string;
  action_items: string[];
  summary: string;
  raw?: string;
}

export function buildPrompt(layer: number, products: ProductForAnalysis[]): string {
  const productList = products
    .map(
      (p) =>
        `順位${p.rank ?? '-'}: 「${p.title}」 ${p.price ?? '-'}円 ` +
        `レビュー${p.review_count ?? '-'}件(${p.review_score ?? '-'}) ` +
        `${p.is_featured ? '[特集]' : ''} ${p.is_top_brand ? '[トップブランド]' : ''} ` +
        `${p.has_free_shipping ? '[送料無料]' : ''}`
    )
    .join('\n');

  const layerLabel =
    layer === 1 ? '木製アクセサリー' : layer === 2 ? 'アクセサリーカテゴリ全体' : '全体ランキング';

  return `
あなたはハンドメイドアクセサリーの市場分析専門家です。
以下はminneの「${layerLabel}」の検索/カテゴリ上位商品です。

【商品リスト】
${productList}

分析してください。Cloud9は木製バングル・リング・イヤーカフ専業の作家ブランドです。

1. タイトルに共通するキーワード・訴求パターン
2. 価格帯の傾向（上位に多い価格帯、レビューとの関係）
3. 特集掲載・トップブランドの共通点
4. 市場の活性度（ニッチか主流か）
5. Cloud9へのアクション提案（差別化・タイトル改善・価格戦略）

必ずJSONのみで回答:
{
  "title_patterns": ["キーワード1", "キーワード2"],
  "price_insight": "文章",
  "feature_insight": "文章",
  "market_scale": "文章",
  "action_items": ["アクション1", "アクション2", "アクション3"],
  "summary": "200字以内の要約"
}`;
}

export async function analyzeProducts(
  layer: number,
  products: ProductForAnalysis[]
): Promise<{ json: AnalysisResult; raw: string }> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) throw new Error('GEMINI_API_KEY が設定されていません');

  const prompt = buildPrompt(layer, products);
  const genAI = new GoogleGenerativeAI(apiKey);
  const model = genAI.getGenerativeModel({
    model: process.env.GEMINI_MODEL || 'gemini-2.5-flash',
  });
  const result = await model.generateContent(prompt);
  const text = result.response.text();

  const jsonMatch = text.match(/\{[\s\S]*\}/);
  const json: AnalysisResult = jsonMatch
    ? JSON.parse(jsonMatch[0])
    : ({ raw: text } as AnalysisResult);

  return { json, raw: text };
}

export const LAYER_LABELS: Record<number, string> = {
  1: '木製アクセサリー',
  2: 'アクセサリーカテゴリ全体',
  3: '全体ランキング',
};
