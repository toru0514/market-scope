import { NextRequest } from 'next/server';
import { runScraper } from '@/lib/scraper/minne';
import { createServiceClient } from '@/lib/supabase';

export const runtime = 'nodejs';
export const maxDuration = 300; // 5分

export async function POST(req: NextRequest) {
  const { layers } = (await req.json()) as { layers: number[] };

  const encoder = new TextEncoder();
  const stream = new ReadableStream({
    async start(controller) {
      const send = (data: Record<string, unknown>) => {
        try {
          controller.enqueue(encoder.encode(`data: ${JSON.stringify(data)}\n\n`));
        } catch {
          // controllerが既に閉じている場合は無視
        }
      };
      const log = (msg: string) => send({ msg });

      try {
        if (!Array.isArray(layers) || layers.length === 0) {
          throw new Error('Layerが選択されていません');
        }

        log('スクレイピング開始...');
        const products = await runScraper(layers, log);

        if (products.length === 0) {
          log('⚠️ 取得件数が0件でした（セレクタ調整が必要かもしれません）');
          send({ done: true, count: 0 });
          return;
        }

        log(`Supabaseに保存中 (${products.length}件)...`);
        const supabase = createServiceClient();

        // 今回分をinsert（重複は気にせず積み上げ。scraped_atで区別）
        const { error } = await supabase.from('ms_products').insert(products);
        if (error) throw new Error(error.message);

        log(`✅ 完了: ${products.length}件保存しました`);
        send({ done: true, count: products.length });
      } catch (e) {
        const message = e instanceof Error ? e.message : String(e);
        log(`❌ エラー: ${message}`);
        send({ error: message });
      } finally {
        controller.close();
      }
    },
  });

  return new Response(stream, {
    headers: {
      'Content-Type': 'text/event-stream; charset=utf-8',
      'Cache-Control': 'no-cache, no-transform',
      Connection: 'keep-alive',
    },
  });
}
