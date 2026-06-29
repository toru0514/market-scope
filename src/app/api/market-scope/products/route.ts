import { NextRequest, NextResponse } from 'next/server';
import { createServiceClient } from '@/lib/supabase';

export const runtime = 'nodejs';

export async function GET(req: NextRequest) {
  try {
    const supabase = createServiceClient();
    const sp = req.nextUrl.searchParams;
    const layerParam = sp.get('layer');
    const latestOnly = sp.get('latest') !== 'false';

    const layer = layerParam ? parseInt(layerParam) : 1;

    // 最新バッチのscraped_atを取得
    const { data: latest } = await supabase
      .from('ms_products')
      .select('scraped_at')
      .eq('layer', layer)
      .order('scraped_at', { ascending: false })
      .limit(1);

    if (!latest?.length) {
      return NextResponse.json({ products: [], scraped_at: null });
    }

    let query = supabase.from('ms_products').select('*').eq('layer', layer);

    if (latestOnly) {
      const latestDate = latest[0].scraped_at;
      query = query.gte(
        'scraped_at',
        new Date(new Date(latestDate).getTime() - 60000).toISOString()
      );
    }

    const { data, error } = await query
      .order('search_query', { ascending: true })
      .order('rank', { ascending: true })
      .limit(1000);

    if (error) throw new Error(error.message);

    return NextResponse.json({
      products: data ?? [],
      scraped_at: latest[0].scraped_at,
    });
  } catch (e) {
    const message = e instanceof Error ? e.message : String(e);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
