'use client';

import { useState } from 'react';
import { Save, Sparkles, RefreshCw, Check } from 'lucide-react';
import type { InvestorProfile } from '@/lib/investor-token';

const inp  = "w-full rounded-lg px-3 py-2 text-sm border outline-none focus:ring-2 focus:ring-blue-100";
const inpS = { background: 'white', borderColor: '#e0ddd3', color: '#22304d' };

interface Props {
  investor: InvestorProfile;
  token: string;
}

export default function ProfileEditor({ investor, token }: Props) {
  const [form, setForm] = useState({
    name:         investor.name,
    org:          investor.org          ?? '',
    role:         investor.role         ?? '',
    email:        investor.email        ?? '',
    phone:        investor.phone        ?? '',
    bio:          investor.bio          ?? '',
    tags:         (investor.tags ?? []).join(', '),
    mode_default: investor.mode_default ?? 'どちらでも',
    company_url:  investor.company_url  ?? '',
  });
  const [saving,    setSaving]    = useState(false);
  const [saved,     setSaved]     = useState(false);
  const [error,     setError]     = useState('');

  // AI bio generation state
  const [showAI,    setShowAI]    = useState(false);
  const [hints,     setHints]     = useState('');
  const [aiDraft,   setAiDraft]   = useState('');
  const [generating, setGenerating] = useState(false);
  const [aiError,   setAiError]   = useState('');

  function set(key: string, val: string) {
    setForm(f => ({ ...f, [key]: val }));
    setSaved(false);
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!form.name.trim()) { setError('氏名は必須です'); return; }
    setSaving(true);
    setError('');
    const res = await fetch(`/api/investor/${token}/profile`, {
      method:  'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body:    JSON.stringify({
        ...form,
        tags: form.tags.split(/[,、\s]+/).filter(Boolean),
      }),
    });
    if (res.ok) { setSaved(true); } else { setError('保存に失敗しました'); }
    setSaving(false);
  }

  async function generateBio() {
    if (!hints.trim()) return;
    setGenerating(true);
    setAiError('');
    const res = await fetch(`/api/investor/${token}/bio-generate`, {
      method:  'POST',
      headers: { 'Content-Type': 'application/json' },
      body:    JSON.stringify({ hints }),
    });
    const json = await res.json();
    if (res.ok) { setAiDraft(json.bio); }
    else { setAiError(json.error ?? 'AI生成に失敗しました'); }
    setGenerating(false);
  }

  function applyDraft() {
    set('bio', aiDraft);
    setShowAI(false);
    setAiDraft('');
    setHints('');
  }

  const section = "rounded-xl border p-5 space-y-4 mb-4";
  const sectionS = { background: 'white', borderColor: '#e0ddd3' };

  return (
    <form onSubmit={save} className="space-y-0">
      {/* Basic info */}
      <div className={section} style={sectionS}>
        <h2 className="text-sm font-semibold" style={{ color: '#22304d' }}>基本情報</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="md:col-span-2">
            <label className="block text-xs font-medium mb-1 opacity-60" style={{ color: '#22304d' }}>氏名 *</label>
            <input value={form.name} onChange={e => set('name', e.target.value)} className={inp} style={inpS} required />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1 opacity-60" style={{ color: '#22304d' }}>組織・ファンド名</label>
            <input value={form.org} onChange={e => set('org', e.target.value)} className={inp} style={inpS} />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1 opacity-60" style={{ color: '#22304d' }}>役職・肩書</label>
            <input value={form.role} onChange={e => set('role', e.target.value)} className={inp} style={inpS} />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1 opacity-60" style={{ color: '#22304d' }}>メールアドレス</label>
            <input type="email" value={form.email} onChange={e => set('email', e.target.value)} className={inp} style={inpS} />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1 opacity-60" style={{ color: '#22304d' }}>電話番号</label>
            <input type="tel" value={form.phone} onChange={e => set('phone', e.target.value)} className={inp} style={inpS} />
          </div>
          <div className="md:col-span-2">
            <label className="block text-xs font-medium mb-1 opacity-60" style={{ color: '#22304d' }}>会社・ファンドURL</label>
            <input type="url" value={form.company_url} onChange={e => set('company_url', e.target.value)} className={inp} style={inpS} placeholder="https://example.com" />
          </div>
        </div>
      </div>

      {/* Investment profile */}
      <div className={section} style={sectionS}>
        <h2 className="text-sm font-semibold" style={{ color: '#22304d' }}>投資プロフィール</h2>
        <div>
          <label className="block text-xs font-medium mb-1 opacity-60" style={{ color: '#22304d' }}>投資領域タグ（カンマ区切り）</label>
          <input value={form.tags} onChange={e => set('tags', e.target.value)} className={inp} style={inpS} placeholder="SaaS, AI, フィンテック" />
        </div>
        <div>
          <label className="block text-xs font-medium mb-1 opacity-60" style={{ color: '#22304d' }}>面談形式</label>
          <select value={form.mode_default} onChange={e => set('mode_default', e.target.value)} className={inp} style={inpS}>
            <option value="どちらでも">どちらでも可</option>
            <option value="対面">対面希望</option>
            <option value="オンライン">オンライン希望</option>
          </select>
        </div>

        {/* Bio */}
        <div>
          <div className="flex items-center justify-between mb-1">
            <label className="text-xs font-medium opacity-60" style={{ color: '#22304d' }}>紹介文</label>
            <button type="button" onClick={() => setShowAI(v => !v)}
              className="flex items-center gap-1 text-xs px-2 py-1 rounded-lg border"
              style={{ borderColor: '#c8b97a', color: '#b07d22', background: '#fefbe8' }}>
              <Sparkles size={11} />AIで下書き
            </button>
          </div>
          <textarea value={form.bio} onChange={e => set('bio', e.target.value)}
            rows={5} className={inp} style={inpS}
            placeholder="投資領域、得意な支援、投資ステージなどを記入してください" />
        </div>

        {/* AI bio panel */}
        {showAI && (
          <div className="rounded-xl border p-4 space-y-3" style={{ background: '#fefdf8', borderColor: '#e8dfa5' }}>
            <p className="text-xs font-medium" style={{ color: '#b07d22' }}>
              <Sparkles size={11} className="inline mr-1" />
              AI紹介文生成 — 以下に投資家としての情報を自由に入力してください
            </p>
            <textarea value={hints} onChange={e => setHints(e.target.value)}
              rows={4} className={inp} style={{ ...inpS, background: 'white' }}
              placeholder="例：SaaS・AI領域を中心に投資。シードからシリーズAまで。海外調達支援が得意。過去10社に投資し3社がIPO。起業家出身でプロダクト面でのサポートを重視。" />
            {aiError && <p className="text-xs text-red-600">{aiError}</p>}
            {aiDraft && (
              <div className="rounded-lg p-3 text-sm" style={{ background: 'white', borderColor: '#e0ddd3', border: '1px solid' }}>
                <p className="whitespace-pre-wrap" style={{ color: '#22304d' }}>{aiDraft}</p>
                <div className="flex gap-2 mt-3">
                  <button type="button" onClick={applyDraft}
                    className="flex items-center gap-1 text-xs px-3 py-1.5 rounded-lg text-white"
                    style={{ background: '#2e7d5b' }}>
                    <Check size={11} />この文を使う
                  </button>
                  <button type="button" onClick={generateBio} disabled={generating}
                    className="flex items-center gap-1 text-xs px-3 py-1.5 rounded-lg border"
                    style={{ borderColor: '#e0ddd3', color: '#22304d' }}>
                    <RefreshCw size={11} />再生成
                  </button>
                </div>
              </div>
            )}
            {!aiDraft && (
              <button type="button" onClick={generateBio} disabled={generating || !hints.trim()}
                className="flex items-center gap-2 text-sm px-4 py-2 rounded-lg text-white disabled:opacity-40"
                style={{ background: '#b07d22' }}>
                {generating ? <><RefreshCw size={13} className="animate-spin" />生成中…</> : <><Sparkles size={13} />生成する</>}
              </button>
            )}
          </div>
        )}
      </div>

      {/* Slot info (read-only) */}
      <div className="text-xs px-1 mb-4 opacity-50" style={{ color: '#22304d' }}>
        枠の長さ: {investor.slot_minutes}分（変更は事務局へご連絡ください）
      </div>

      {error && <p className="text-sm text-red-600 mb-2">{error}</p>}

      <button type="submit" disabled={saving}
        className="w-full flex items-center justify-center gap-2 rounded-xl py-3 text-sm font-medium text-white disabled:opacity-50"
        style={{ background: '#22304d' }}>
        {saving ? '保存中…' : saved ? <><Check size={14} />保存しました</> : <><Save size={14} />プロフィールを保存</>}
      </button>
    </form>
  );
}
