'use client';

import { useMemo } from 'react';
import { MsProduct } from '@/lib/types';

// 除外する助詞・記号など
const STOPWORDS = new Set([
  'の', 'と', 'や', 'で', 'に', 'を', 'は', 'が', 'も', 'な', '・', '】', '【',
  'cm', 'mm', 'set', 'and', 'the',
]);

function tokenize(title: string): string[] {
  // 記号・空白で分割し、日本語の連続塊と英数字塊を抽出
  return title
    .replace(/[【】\[\]()（）|/＼\\,、。!！?？★☆♪♡♥#＃]/g, ' ')
    .split(/\s+/)
    .map((t) => t.trim())
    .filter((t) => t.length >= 2 && !STOPWORDS.has(t.toLowerCase()));
}

export default function KeywordCloud({ products }: { products: MsProduct[] }) {
  const top = useMemo(() => {
    const counts = new Map<string, number>();
    for (const p of products) {
      const tokens = new Set(tokenize(p.title));
      for (const tk of tokens) {
        counts.set(tk, (counts.get(tk) ?? 0) + 1);
      }
    }
    return Array.from(counts.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 20);
  }, [products]);

  const max = top[0]?.[1] ?? 1;

  return (
    <section className="rounded-lg border border-gray-200 bg-white p-5 shadow-sm">
      <h2 className="mb-3 text-lg font-semibold text-gray-800">タイトル頻出キーワード Top20</h2>
      {top.length === 0 ? (
        <p className="text-sm text-gray-400">データがありません</p>
      ) : (
        <div className="flex flex-wrap gap-2">
          {top.map(([word, count]) => {
            const scale = 0.85 + (count / max) * 0.9;
            return (
              <span
                key={word}
                className="rounded-full bg-emerald-50 px-3 py-1 text-emerald-800"
                style={{ fontSize: `${scale}rem` }}
                title={`${count}回`}
              >
                {word} <span className="text-emerald-500">{count}</span>
              </span>
            );
          })}
        </div>
      )}
    </section>
  );
}
