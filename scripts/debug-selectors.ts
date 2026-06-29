// スクレイパー動作確認スクリプト
// 実行: npx tsx scripts/debug-selectors.ts
//   各Layerから1ターゲットずつ実スクレイピングし、先頭数件を出力する。
// セレクタが壊れた場合の調査にも使う。

import { runScraper } from '../src/lib/scraper/minne';

async function main() {
  // 全Layerを1ターゲットずつに絞るのは難しいので、ここでは Layer1 と Layer3 を実行する
  // （Layer2 は Layer1 と同じモダンレイアウト）
  const layers = process.argv.slice(2).map(Number).filter((n) => !Number.isNaN(n));
  const targetLayers = layers.length ? layers : [1, 3];

  console.log(`\n🔍 Layer ${targetLayers.join(', ')} を実スクレイピングします...\n`);

  const products = await runScraper(targetLayers, (msg) => console.log(msg));

  console.log(`\n=== 合計 ${products.length} 件 ===\n`);

  // クエリごとに先頭3件をサンプル表示
  const byQuery = new Map<string, typeof products>();
  for (const p of products) {
    const arr = byQuery.get(p.search_query) ?? [];
    arr.push(p);
    byQuery.set(p.search_query, arr);
  }
  for (const [q, arr] of byQuery) {
    console.log(`\n--- [${q}] ${arr.length}件 ---`);
    arr.slice(0, 3).forEach((p) => {
      console.log(
        `  #${p.rank} 「${p.title}」 ${p.price ?? '-'}円 / ${p.seller_name ?? '-'} / ` +
          `★${p.review_score ?? '-'}(${p.review_count ?? '-'}) ` +
          `${p.is_top_brand ? '[TB]' : ''}${p.has_free_shipping ? '[送料無料]' : ''}`
      );
      console.log(`     img: ${p.image_url ?? '-'}`);
      console.log(`     url: ${p.item_url ?? '-'}`);
    });
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
