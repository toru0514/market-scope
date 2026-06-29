'use client';

import { useEffect, useState } from 'react';
import { MsNote, NOTE_CATEGORIES } from '@/lib/types';

export default function NoteEditor() {
  const [category, setCategory] = useState<string>('pricing');
  const [content, setContent] = useState('');
  const [sourceUrl, setSourceUrl] = useState('');
  const [tagsInput, setTagsInput] = useState('');
  const [notes, setNotes] = useState<MsNote[]>([]);
  const [saving, setSaving] = useState(false);

  const loadNotes = async () => {
    try {
      const res = await fetch('/api/market-scope/notes');
      const data = await res.json();
      if (data.notes) setNotes(data.notes);
    } catch {
      // 無視
    }
  };

  useEffect(() => {
    loadNotes();
  }, []);

  const save = async () => {
    if (!content.trim()) return;
    setSaving(true);
    try {
      const tags = tagsInput
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean);
      const res = await fetch('/api/market-scope/notes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ category, content, source_url: sourceUrl, tags }),
      });
      const data = await res.json();
      if (data.note) {
        setContent('');
        setSourceUrl('');
        setTagsInput('');
        await loadNotes();
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className="rounded-lg border border-gray-200 bg-white p-5 shadow-sm">
      <h2 className="mb-3 text-lg font-semibold text-gray-800">知見メモ</h2>

      <div className="mb-3 flex flex-wrap items-center gap-2">
        <select
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          className="rounded border border-gray-300 px-2 py-1 text-sm"
        >
          {NOTE_CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
      </div>

      <textarea
        value={content}
        onChange={(e) => setContent(e.target.value)}
        placeholder="気づいたこと・知見を記録..."
        rows={3}
        className="mb-2 w-full rounded border border-gray-300 p-2 text-sm"
      />

      <div className="mb-3 flex flex-wrap gap-2">
        <input
          value={sourceUrl}
          onChange={(e) => setSourceUrl(e.target.value)}
          placeholder="参照URL (任意)"
          className="flex-1 rounded border border-gray-300 px-2 py-1 text-sm"
        />
        <input
          value={tagsInput}
          onChange={(e) => setTagsInput(e.target.value)}
          placeholder="タグ (カンマ区切り)"
          className="flex-1 rounded border border-gray-300 px-2 py-1 text-sm"
        />
        <button
          onClick={save}
          disabled={saving || !content.trim()}
          className="rounded-md bg-emerald-600 px-4 py-1 text-sm font-medium text-white hover:bg-emerald-700 disabled:opacity-50"
        >
          {saving ? '保存中...' : '保存'}
        </button>
      </div>

      <div className="max-h-72 space-y-2 overflow-y-auto">
        {notes.length === 0 ? (
          <p className="text-sm text-gray-400">まだメモがありません</p>
        ) : (
          notes.map((n) => (
            <div key={n.id} className="rounded border border-gray-100 bg-gray-50 p-3 text-sm">
              <div className="mb-1 flex items-center gap-2 text-xs text-gray-500">
                <span className="rounded bg-gray-200 px-2 py-0.5">{n.category}</span>
                <span>{new Date(n.created_at).toLocaleString('ja-JP')}</span>
              </div>
              <p className="whitespace-pre-wrap text-gray-800">{n.content}</p>
              {n.source_url && (
                <a href={n.source_url} target="_blank" rel="noreferrer" className="text-xs text-emerald-600 hover:underline">
                  {n.source_url}
                </a>
              )}
              {n.tags && n.tags.length > 0 && (
                <div className="mt-1 flex flex-wrap gap-1">
                  {n.tags.map((t, i) => (
                    <span key={i} className="rounded bg-emerald-50 px-1.5 text-xs text-emerald-700">
                      #{t}
                    </span>
                  ))}
                </div>
              )}
            </div>
          ))
        )}
      </div>
    </section>
  );
}
