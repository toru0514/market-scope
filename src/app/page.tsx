'use client';

import { useCallback, useEffect, useState } from 'react';
import ScrapePanel from '@/components/ScrapePanel';
import ProductTable from '@/components/ProductTable';
import PriceReviewChart from '@/components/PriceReviewChart';
import KeywordCloud from '@/components/KeywordCloud';
import AnalysisReport from '@/components/AnalysisReport';
import NoteEditor from '@/components/NoteEditor';
import { MsAnalysis, MsProduct } from '@/lib/types';

const TABS = [
  { key: 'l1', label: '木製分析 L1', layer: 1 },
  { key: 'l2', label: 'カテゴリ全体 L2', layer: 2 },
  { key: 'l3', label: 'ランキング L3', layer: 3 },
  { key: 'notes', label: 'メモ', layer: 0 },
] as const;

export default function Home() {
  const [tab, setTab] = useState<(typeof TABS)[number]['key']>('l1');
  const [products, setProducts] = useState<MsProduct[]>([]);
  const [analysis, setAnalysis] = useState<MsAnalysis | null>(null);
  const [scrapedAt, setScrapedAt] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const activeLayer = TABS.find((t) => t.key === tab)?.layer ?? 1;

  const loadData = useCallback(async (layer: number) => {
    if (layer === 0) return;
    setLoading(true);
    try {
      const [pRes, aRes] = await Promise.all([
        fetch(`/api/market-scope/products?layer=${layer}`),
        fetch(`/api/market-scope/analyze?layer=${layer}`),
      ]);
      const pData = await pRes.json();
      const aData = await aRes.json();
      setProducts(pData.products ?? []);
      setScrapedAt(pData.scraped_at ?? null);
      setAnalysis(aData.analyses?.[0] ?? null);
    } catch {
      setProducts([]);
      setAnalysis(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (activeLayer !== 0) loadData(activeLayer);
  }, [activeLayer, loadData]);

  const refresh = useCallback(() => {
    if (activeLayer !== 0) loadData(activeLayer);
  }, [activeLayer, loadData]);

  return (
    <main className="mx-auto max-w-6xl space-y-6 p-4 sm:p-8">
      <header className="flex items-center gap-2">
        <h1 className="text-2xl font-bold text-gray-800">🌳 market-scope</h1>
        <span className="text-sm text-gray-400">minne 市場調査・競合分析</span>
      </header>

      <ScrapePanel onDone={refresh} />

      <div className="flex flex-wrap gap-2 border-b border-gray-200">
        {TABS.map((t) => (
          <button
            key={t.key}
            onClick={() => setTab(t.key)}
            className={`-mb-px border-b-2 px-4 py-2 text-sm font-medium ${
              tab === t.key
                ? 'border-emerald-600 text-emerald-700'
                : 'border-transparent text-gray-500 hover:text-gray-700'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'notes' ? (
        <NoteEditor />
      ) : (
        <div className="space-y-6">
          {scrapedAt && (
            <p className="text-xs text-gray-400">
              最新取得: {new Date(scrapedAt).toLocaleString('ja-JP')}
              {loading && ' (読込中...)'}
            </p>
          )}
          <AnalysisReport analysis={analysis} />
          <div className="grid gap-6 lg:grid-cols-2">
            <PriceReviewChart products={products} />
            <KeywordCloud products={products} />
          </div>
          <ProductTable products={products} />
        </div>
      )}

      <footer className="pt-4 text-center text-xs text-gray-400">
        market-scope · 自社分析専用 · リクエスト間隔3〜5秒 / 1ターゲット最大50件
      </footer>
    </main>
  );
}
