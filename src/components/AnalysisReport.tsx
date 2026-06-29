'use client';

import { MsAnalysis } from '@/lib/types';

export default function AnalysisReport({ analysis }: { analysis: MsAnalysis | null }) {
  if (!analysis) {
    return (
      <section className="rounded-lg border border-gray-200 bg-white p-5 shadow-sm">
        <h2 className="mb-3 text-lg font-semibold text-gray-800">最新AI分析</h2>
        <p className="text-sm text-gray-400">まだ分析結果がありません。「🤖 AI分析実行」を押してください。</p>
      </section>
    );
  }

  const s = analysis.summary_json ?? {};

  return (
    <section className="rounded-lg border border-gray-200 bg-white p-5 shadow-sm">
      <div className="mb-3 flex items-center justify-between">
        <h2 className="text-lg font-semibold text-gray-800">最新AI分析</h2>
        <span className="text-xs text-gray-400">
          {analysis.analysis_type} / {analysis.product_count}件 /{' '}
          {new Date(analysis.created_at).toLocaleString('ja-JP')}
        </span>
      </div>

      {s.summary && (
        <div className="mb-4 rounded-md bg-emerald-50 p-3 text-sm text-emerald-900">
          <span className="font-semibold">要約: </span>
          {s.summary}
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        {s.action_items && s.action_items.length > 0 && (
          <div>
            <h3 className="mb-1 text-sm font-semibold text-gray-700">アクション提案</h3>
            <ul className="list-disc space-y-1 pl-5 text-sm text-gray-700">
              {s.action_items.map((a, i) => (
                <li key={i}>{a}</li>
              ))}
            </ul>
          </div>
        )}

        {s.title_patterns && s.title_patterns.length > 0 && (
          <div>
            <h3 className="mb-1 text-sm font-semibold text-gray-700">タイトル訴求パターン</h3>
            <div className="flex flex-wrap gap-1">
              {s.title_patterns.map((t, i) => (
                <span key={i} className="rounded bg-gray-100 px-2 py-0.5 text-xs text-gray-700">
                  {t}
                </span>
              ))}
            </div>
          </div>
        )}
      </div>

      <div className="mt-4 grid gap-3 text-sm text-gray-700 sm:grid-cols-3">
        {s.price_insight && (
          <div>
            <h3 className="mb-1 font-semibold text-gray-600">価格</h3>
            <p>{s.price_insight}</p>
          </div>
        )}
        {s.feature_insight && (
          <div>
            <h3 className="mb-1 font-semibold text-gray-600">特集/ブランド</h3>
            <p>{s.feature_insight}</p>
          </div>
        )}
        {s.market_scale && (
          <div>
            <h3 className="mb-1 font-semibold text-gray-600">市場規模</h3>
            <p>{s.market_scale}</p>
          </div>
        )}
      </div>

      {s.raw && (
        <pre className="mt-4 overflow-auto rounded bg-gray-50 p-3 text-xs text-gray-600">{s.raw}</pre>
      )}
    </section>
  );
}
