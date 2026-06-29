'use client';

import { useState, useRef, useEffect } from 'react';

const LAYERS = [
  { layer: 1, label: 'Layer1: 木製アクセサリー (Cloud9直接競合)' },
  { layer: 2, label: 'Layer2: カテゴリ全体' },
  { layer: 3, label: 'Layer3: ランキング' },
];

export default function ScrapePanel({ onDone }: { onDone?: () => void }) {
  const [selected, setSelected] = useState<number[]>([1, 2]);
  const [running, setRunning] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [logs, setLogs] = useState<string[]>([]);
  const logEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    logEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [logs]);

  const toggle = (layer: number) => {
    setSelected((prev) =>
      prev.includes(layer) ? prev.filter((l) => l !== layer) : [...prev, layer]
    );
  };

  const addLog = (msg: string) => setLogs((prev) => [...prev, msg]);

  const runScrape = async () => {
    if (selected.length === 0) {
      addLog('⚠️ Layerを選択してください');
      return;
    }
    setRunning(true);
    setLogs([]);
    try {
      const res = await fetch('/api/market-scope/scrape', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ layers: selected }),
      });

      if (!res.body) {
        addLog('❌ レスポンスが空です');
        return;
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const parts = buffer.split('\n\n');
        buffer = parts.pop() ?? '';
        for (const part of parts) {
          const line = part.trim();
          if (!line.startsWith('data:')) continue;
          try {
            const data = JSON.parse(line.slice(5).trim());
            if (data.msg) addLog(data.msg);
            if (data.error) addLog(`❌ ${data.error}`);
            if (data.done) {
              addLog(`🎉 処理終了 (${data.count}件)`);
              onDone?.();
            }
          } catch {
            // パース失敗は無視
          }
        }
      }
    } catch (e) {
      addLog(`❌ 通信エラー: ${e instanceof Error ? e.message : String(e)}`);
    } finally {
      setRunning(false);
    }
  };

  const runAnalyze = async () => {
    if (selected.length === 0) {
      addLog('⚠️ 分析するLayerを選択してください');
      return;
    }
    setAnalyzing(true);
    try {
      for (const layer of selected) {
        addLog(`🤖 Layer${layer} をAI分析中...`);
        const res = await fetch('/api/market-scope/analyze', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ layer }),
        });
        const data = await res.json();
        if (data.error) {
          addLog(`❌ Layer${layer}: ${data.error}`);
        } else {
          addLog(`✅ Layer${layer} 分析完了`);
        }
      }
      onDone?.();
    } catch (e) {
      addLog(`❌ 分析エラー: ${e instanceof Error ? e.message : String(e)}`);
    } finally {
      setAnalyzing(false);
    }
  };

  return (
    <section className="rounded-lg border border-gray-200 bg-white p-5 shadow-sm">
      <h2 className="mb-3 text-lg font-semibold text-gray-800">実行パネル</h2>

      <div className="mb-4 space-y-2">
        {LAYERS.map((l) => (
          <label key={l.layer} className="flex items-center gap-2 text-sm text-gray-700">
            <input
              type="checkbox"
              checked={selected.includes(l.layer)}
              onChange={() => toggle(l.layer)}
              disabled={running || analyzing}
              className="h-4 w-4 rounded border-gray-300"
            />
            {l.label}
          </label>
        ))}
      </div>

      <div className="mb-4 flex flex-wrap gap-3">
        <button
          onClick={runScrape}
          disabled={running || analyzing}
          className="rounded-md bg-emerald-600 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-700 disabled:opacity-50"
        >
          {running ? '⏳ 実行中...' : '🔍 スクレイピング実行'}
        </button>
        <button
          onClick={runAnalyze}
          disabled={running || analyzing}
          className="rounded-md bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-50"
        >
          {analyzing ? '⏳ 分析中...' : '🤖 AI分析実行'}
        </button>
      </div>

      <div className="h-48 overflow-y-auto rounded-md bg-gray-900 p-3 font-mono text-xs text-gray-100">
        {logs.length === 0 ? (
          <p className="text-gray-500">ログはここに表示されます...</p>
        ) : (
          logs.map((log, i) => (
            <div key={i} className="whitespace-pre-wrap">
              ▶ {log}
            </div>
          ))
        )}
        <div ref={logEndRef} />
      </div>
    </section>
  );
}
