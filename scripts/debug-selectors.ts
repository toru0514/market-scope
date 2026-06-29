// セレクタ調整用デバッグスクリプト
// 実行: npx tsx scripts/debug-selectors.ts ["<URL>"]
// 引数なしの場合は Layer1 の「木製 バングル」を対象にする。
//
// 各セレクタ候補のヒット数を出力し、最初の商品カードのHTMLを表示する。
// これを見て src/lib/scraper/selectors.ts を調整する。

import { chromium } from 'playwright';
import { MINNE_SELECTORS } from '../src/lib/scraper/selectors';
import { SCRAPE_TARGETS } from '../src/lib/scraper/minne';

async function main() {
  const url = process.argv[2] ?? SCRAPE_TARGETS[0].url;
  console.log(`\n🔍 デバッグ対象: ${url}\n`);

  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({
    userAgent:
      'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
    locale: 'ja-JP',
  });
  const page = await context.newPage();
  await page.goto(url, { waitUntil: 'networkidle', timeout: 30000 });
  await page.waitForTimeout(3000);

  console.log('=== セレクタ候補ごとのヒット数 ===');
  for (const [group, selectors] of Object.entries(MINNE_SELECTORS)) {
    console.log(`\n[${group}]`);
    for (const sel of selectors as string[]) {
      const count = await page.locator(sel).count().catch(() => -1);
      console.log(`  ${count >= 0 ? count : 'ERR'}\t${sel}`);
    }
  }

  // 最初にヒットした商品カードのHTMLを出力
  console.log('\n=== 最初の商品カードHTML ===');
  for (const sel of MINNE_SELECTORS.itemCard) {
    const count = await page.locator(sel).count();
    if (count > 0) {
      const html = await page.locator(sel).first().innerHTML();
      console.log(`(matched: ${sel})\n`);
      console.log(html.slice(0, 3000));
      break;
    }
  }

  await browser.close();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
