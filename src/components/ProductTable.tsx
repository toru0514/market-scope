'use client';

import { useMemo, useState } from 'react';
import { MsProduct } from '@/lib/types';

type SortKey = 'rank' | 'price' | 'review_count' | 'review_score';

export default function ProductTable({ products }: { products: MsProduct[] }) {
  const [sortKey, setSortKey] = useState<SortKey>('rank');
  const [asc, setAsc] = useState(true);
  const [featuredOnly, setFeaturedOnly] = useState(false);
  const [topBrandOnly, setTopBrandOnly] = useState(false);
  const [queryFilter, setQueryFilter] = useState<string>('all');

  const queries = useMemo(
    () => Array.from(new Set(products.map((p) => p.search_query).filter(Boolean))) as string[],
    [products]
  );

  const filtered = useMemo(() => {
    let rows = [...products];
    if (featuredOnly) rows = rows.filter((p) => p.is_featured);
    if (topBrandOnly) rows = rows.filter((p) => p.is_top_brand);
    if (queryFilter !== 'all') rows = rows.filter((p) => p.search_query === queryFilter);

    rows.sort((a, b) => {
      const av = a[sortKey] ?? 0;
      const bv = b[sortKey] ?? 0;
      return asc ? Number(av) - Number(bv) : Number(bv) - Number(av);
    });
    return rows;
  }, [products, featuredOnly, topBrandOnly, queryFilter, sortKey, asc]);

  const setSort = (key: SortKey) => {
    if (sortKey === key) setAsc(!asc);
    else {
      setSortKey(key);
      setAsc(true);
    }
  };

  const arrow = (key: SortKey) => (sortKey === key ? (asc ? ' ▲' : ' ▼') : '');

  return (
    <section className="rounded-lg border border-gray-200 bg-white p-5 shadow-sm">
      <h2 className="mb-3 text-lg font-semibold text-gray-800">
        商品テーブル <span className="text-sm font-normal text-gray-500">({filtered.length}件)</span>
      </h2>

      <div className="mb-3 flex flex-wrap items-center gap-3 text-sm">
        <select
          value={queryFilter}
          onChange={(e) => setQueryFilter(e.target.value)}
          className="rounded border border-gray-300 px-2 py-1"
        >
          <option value="all">すべてのクエリ</option>
          {queries.map((q) => (
            <option key={q} value={q}>
              {q}
            </option>
          ))}
        </select>
        <label className="flex items-center gap-1">
          <input type="checkbox" checked={featuredOnly} onChange={(e) => setFeaturedOnly(e.target.checked)} />
          特集のみ
        </label>
        <label className="flex items-center gap-1">
          <input type="checkbox" checked={topBrandOnly} onChange={(e) => setTopBrandOnly(e.target.checked)} />
          トップブランドのみ
        </label>
      </div>

      <div className="max-h-[480px] overflow-auto rounded border border-gray-100">
        <table className="w-full text-left text-sm">
          <thead className="sticky top-0 bg-gray-50 text-gray-600">
            <tr>
              <th className="cursor-pointer px-3 py-2" onClick={() => setSort('rank')}>
                順位{arrow('rank')}
              </th>
              <th className="px-3 py-2">タイトル</th>
              <th className="cursor-pointer px-3 py-2" onClick={() => setSort('price')}>
                価格{arrow('price')}
              </th>
              <th className="cursor-pointer px-3 py-2" onClick={() => setSort('review_count')}>
                レビュー{arrow('review_count')}
              </th>
              <th className="cursor-pointer px-3 py-2" onClick={() => setSort('review_score')}>
                評価{arrow('review_score')}
              </th>
              <th className="px-3 py-2">フラグ</th>
              <th className="px-3 py-2">店舗</th>
              <th className="px-3 py-2">URL</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((p) => (
              <tr key={p.id} className="border-t border-gray-100 hover:bg-gray-50">
                <td className="px-3 py-2 text-gray-500">{p.rank ?? '-'}</td>
                <td className="px-3 py-2 max-w-xs truncate" title={p.title}>
                  {p.title}
                </td>
                <td className="px-3 py-2">{p.price ? `¥${p.price.toLocaleString()}` : '-'}</td>
                <td className="px-3 py-2">{p.review_count ?? '-'}</td>
                <td className="px-3 py-2">{p.review_score ?? '-'}</td>
                <td className="px-3 py-2 whitespace-nowrap text-xs">
                  {p.is_featured && <span className="mr-1 rounded bg-amber-100 px-1 text-amber-700">特集</span>}
                  {p.is_top_brand && <span className="mr-1 rounded bg-purple-100 px-1 text-purple-700">TB</span>}
                  {p.has_free_shipping && <span className="rounded bg-sky-100 px-1 text-sky-700">送料無</span>}
                </td>
                <td className="px-3 py-2 max-w-[120px] truncate text-gray-500" title={p.seller_name ?? ''}>
                  {p.seller_name ?? '-'}
                </td>
                <td className="px-3 py-2">
                  {p.item_url ? (
                    <a href={p.item_url} target="_blank" rel="noreferrer" className="text-emerald-600 hover:underline">
                      開く
                    </a>
                  ) : (
                    '-'
                  )}
                </td>
              </tr>
            ))}
            {filtered.length === 0 && (
              <tr>
                <td colSpan={8} className="px-3 py-6 text-center text-gray-400">
                  データがありません
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}
