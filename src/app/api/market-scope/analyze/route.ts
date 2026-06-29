import { NextRequest, NextResponse } from 'next/server';
import { createServiceClient } from '@/lib/supabase';
import { analyzeProducts, LAYER_LABELS, ProductForAnalysis } from '@/lib/analyzer/gemini';

export const runtime = 'nodejs';
export const maxDuration = 120;

export async function POST(req: NextRequest) {
  try {
    const { layer } = (await req.json()) as { layer: number };
    const supabase = createServiceClient();

    // 直近の取得分を使う（最新のscraped_atのバッチ）
    const { data: latest } = await supabase
      .from('ms_products')
      .select('scraped_at')
      .eq('layer', layer)
      .order('scraped_at', { ascending: false })
      .limit(1);

    if (!latest?.length) return NextResponse.json({ error: 'データなし' }, { status: 400 });

    const latestDate = latest[0].scraped_at;
    const { data: products } = await supabase
      .from('ms_products')
      .select('*')
      .eq('layer', layer)
      .gte('scraped_at', new Date(new Date(latestDate).getTime() - 60000).toISOString()) // ±1分
      .order('rank', { ascending: true });

    if (!products?.length) return NextResponse.json({ error: 'データなし' }, { status: 400 });

    const forAnalysis: ProductForAnalysis[] = products.map((p) => ({
      rank: p.rank,
      title: p.title,
      price: p.price,
      review_count: p.review_count,
      review_score: p.review_score,
      is_featured: p.is_featured,
      is_top_brand: p.is_top_brand,
      has_free_shipping: p.has_free_shipping,
    }));

    const { json, raw } = await analyzeProducts(layer, forAnalysis);

    await supabase.from('ms_analyses').insert({
      analysis_type: LAYER_LABELS[layer] ?? `layer_${layer}`,
      target_layer: layer,
      product_count: products.length,
      summary_json: json,
      raw_response: raw,
    });

    return NextResponse.json(json);
  } catch (e) {
    const message = e instanceof Error ? e.message : String(e);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

// 最新の分析結果を取得
export async function GET(req: NextRequest) {
  try {
    const supabase = createServiceClient();
    const layerParam = req.nextUrl.searchParams.get('layer');

    let query = supabase
      .from('ms_analyses')
      .select('*')
      .order('created_at', { ascending: false });

    if (layerParam) query = query.eq('target_layer', parseInt(layerParam));

    const { data, error } = await query.limit(20);
    if (error) throw new Error(error.message);

    return NextResponse.json({ analyses: data ?? [] });
  } catch (e) {
    const message = e instanceof Error ? e.message : String(e);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
