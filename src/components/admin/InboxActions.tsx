'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { toast } from '@/components/ui/Toast';
import { Wand2, X, ChevronDown, MousePointer } from 'lucide-react';
import ManualAssignPanel from './ManualAssignPanel';

interface Props {
  ventureId: string;
  ventureName: string;
  investors: { id: string; name: string; org: string | null; color: string }[];
}

export default function InboxActions({ ventureId, ventureName, investors }: Props) {
  const router = useRouter();
  const [mode, setMode]   = useState<'ai' | 'manual'>('ai');
  const [selected, setSelected] = useState<string[]>([]);
  const [loading, setLoading]   = useState(false);
  const [showInvestors, setShowInvestors] = useState(false);

  function toggleInvestor(id: string) {
    setSelected(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]);
  }

  async function patch(body: Record<string, unknown>) {
    const res = await fetch(`/api/ventures/${ventureId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    return res.ok;
  }

  async function sendToProposal() {
    setLoading(true);
    const body: Record<string, unknown> = { status: '提案待ち' };
    if (selected.length > 0) body.candidate_investor_ids = selected;
    const ok = await patch(body);
    if (ok) { toast('自動提案に回しました'); router.refresh(); }
    else toast('更新に失敗しました', 'error');
    setLoading(false);
  }

  async function dismiss() {
    setLoading(true);
    const ok = await patch({ status: '見送り' });
    if (ok) { toast('見送りにしました'); router.refresh(); }
    else toast('更新に失敗しました', 'error');
    setLoading(false);
  }

  return (
    <div className="space-y-3">
      {/* Mode selector */}
      <div className="flex gap-1 rounded-lg p-1" style={{ background: '#ede9e0' }}>
        {([
          { id: 'ai'     as const, label: 'AIに提案させる', icon: Wand2 },
          { id: 'manual' as const, label: '手動で割当てる', icon: MousePointer },
        ] as const).map(({ id, label, icon: Icon }) => (
          <button key={id} onClick={() => setMode(id)}
            className="flex-1 flex items-center justify-center gap-1.5 py-1.5 rounded-md text-xs font-medium transition-all"
            style={{
              background: mode === id ? 'white' : 'transparent',
              color: 'var(--navy)',
              boxShadow: mode === id ? '0 1px 3px rgba(0,0,0,0.08)' : 'none',
              opacity: mode === id ? 1 : 0.55,
            }}>
            <Icon size={12} />{label}
          </button>
        ))}
      </div>

      {/* AI proposal mode */}
      {mode === 'ai' && (
        <div className="space-y-3">
          {/* Optional investor filter */}
          <div>
            <button onClick={() => setShowInvestors(!showInvestors)}
              className="flex items-center gap-2 text-sm w-full text-left"
              style={{ color: 'var(--navy)' }}>
              <span className="font-medium">候補投資家を絞り込む（任意）</span>
              {selected.length > 0 && (
                <span className="font-mono-jp text-xs px-2 py-0.5 rounded-full bg-blue-100 text-blue-800">
                  {selected.length}名
                </span>
              )}
              <ChevronDown size={14}
                className={`ml-auto transition-transform ${showInvestors ? 'rotate-180' : ''}`} />
            </button>

            {showInvestors && (
              <div className="mt-2 grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                {investors.map(inv => (
                  <label key={inv.id}
                    className="flex items-center gap-2 px-3 py-2 rounded-lg border cursor-pointer text-sm transition-colors"
                    style={{ borderColor: selected.includes(inv.id) ? '#2d5b8a' : 'var(--ruled)',
                             background: selected.includes(inv.id) ? '#eff6ff' : undefined }}>
                    <input type="checkbox"
                      checked={selected.includes(inv.id)}
                      onChange={() => toggleInvestor(inv.id)}
                      className="rounded" />
                    <div className="w-2 h-2 rounded-full flex-shrink-0" style={{ background: inv.color }} />
                    <span style={{ color: 'var(--navy)' }}>{inv.name}</span>
                    {inv.org && <span className="text-xs opacity-50 truncate">{inv.org}</span>}
                  </label>
                ))}
              </div>
            )}
          </div>

          <div className="flex gap-2">
            <button onClick={sendToProposal} disabled={loading}
              className="flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium text-white disabled:opacity-40"
              style={{ background: '#2d5b8a' }}>
              <Wand2 size={14} />自動提案に回す
            </button>
            <button onClick={dismiss} disabled={loading}
              className="flex items-center gap-2 px-4 py-2 rounded-lg text-sm border disabled:opacity-40"
              style={{ borderColor: 'var(--ruled)', color: 'var(--navy)' }}>
              <X size={14} />見送り
            </button>
          </div>
        </div>
      )}

      {/* Manual assignment mode */}
      {mode === 'manual' && (
        <div className="space-y-3">
          <ManualAssignPanel ventureId={ventureId} ventureName={ventureName} />
          <button onClick={dismiss} disabled={loading}
            className="flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs border disabled:opacity-40"
            style={{ borderColor: 'var(--ruled)', color: 'var(--navy)' }}>
            <X size={12} />この企業を見送り
          </button>
        </div>
      )}
    </div>
  );
}
