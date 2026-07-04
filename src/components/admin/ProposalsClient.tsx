'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { toast } from '@/components/ui/Toast';
import { CheckCircle, XCircle, RotateCcw, AlertTriangle, Plus, ChevronRight } from 'lucide-react';
import { formatDate, formatTime } from '@/lib/utils';
import Link from 'next/link';

interface Slot { id: string; start_time: string; end_time: string; sessions: { id: string; date: string } | null }
interface Investor { id: string; name: string; color: string | null }
interface Venture { id: string; name: string; contact_name: string | null; status: string }

export interface ProposalItem {
  id: string;
  venture_id: string;
  investor_id: string;
  slot_id: string | null;
  score: number | null;
  has_conflict: boolean;
  no_slot: boolean;
  reason: string | null;
  status: string;
  generated_at: string;
  ventures: Venture | null;
  investors: Investor | null;
  slots: Slot | null;
}

interface Props {
  pending:  ProposalItem[];   // status='提案中'
  declined: ProposalItem[];   // status='見送り'
}

function scoreStyle(score: number | null): React.CSSProperties {
  if (score === null) return { background: '#f3f4f6', color: '#6b7280' };
  if (score >= 60)   return { background: '#dcfce7', color: '#15803d' };
  if (score >= 30)   return { background: '#dbeafe', color: '#1d4ed8' };
  return              { background: '#f3f4f6', color: '#6b7280' };
}

function ProposalActionButtons({ proposalId, loading, onAction }: {
  proposalId: string;
  loading: boolean;
  onAction: (action: 'approve' | 'decline' | 'restore') => void;
}) {
  return (
    <div className="flex items-center gap-2">
      <button onClick={() => onAction('approve')} disabled={loading}
        className="flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-lg text-white disabled:opacity-50"
        style={{ background: '#2e7d5b' }}>
        <CheckCircle size={12} />承認
      </button>
      <button onClick={() => onAction('decline')} disabled={loading}
        className="flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-lg border disabled:opacity-50"
        style={{ borderColor: '#c2342e', color: '#c2342e' }}>
        <XCircle size={12} />見送り
      </button>
    </div>
  );
}

export default function ProposalsClient({ pending, declined }: Props) {
  const router = useRouter();
  const [tab, setTab]         = useState<'pending' | 'declined'>('pending');
  const [selectedVId, setSelectedVId] = useState<string | null>(
    pending.length > 0 ? (pending[0].ventures?.id ?? null) : null
  );
  const [loadingId, setLoadingId] = useState<string | null>(null);

  // Group pending proposals by venture
  const ventureMap = new Map<string, { venture: Venture; proposals: ProposalItem[] }>();
  for (const p of pending) {
    if (!p.ventures) continue;
    const key = p.venture_id;
    const entry = ventureMap.get(key) ?? { venture: p.ventures, proposals: [] };
    entry.proposals.push(p);
    ventureMap.set(key, entry);
  }
  const ventureList = [...ventureMap.values()]
    .sort((a, b) => a.venture.name.localeCompare(b.venture.name, 'ja'));

  const selected = selectedVId ? ventureMap.get(selectedVId) : null;
  const selectedProposals = (selected?.proposals ?? [])
    .sort((a, b) => (b.score ?? 0) - (a.score ?? 0));

  async function action(proposalId: string, act: 'approve' | 'decline' | 'restore') {
    setLoadingId(proposalId);
    const res = await fetch(`/api/proposals/${proposalId}`, {
      method:  'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body:    JSON.stringify({ action: act }),
    });
    if (res.ok) {
      toast(act === 'approve' ? '提案を承認しました' : act === 'decline' ? '見送りにしました' : '提案中に戻しました');
      router.refresh();
    } else {
      const j = await res.json().catch(() => ({}));
      toast(j.error ?? '更新に失敗しました', 'error');
    }
    setLoadingId(null);
  }

  const tabs = [
    { id: 'pending'  as const, label: '承認待ち', count: pending.length },
    { id: 'declined' as const, label: '見送り',   count: declined.length },
  ];

  return (
    <div>
      {/* Tab bar */}
      <div className="flex gap-1 rounded-xl p-1 mb-6" style={{ background: '#ede9e0' }}>
        {tabs.map(({ id, label, count }) => (
          <button key={id} onClick={() => setTab(id)}
            className="flex-1 flex items-center justify-center gap-2 py-2 rounded-lg text-sm font-medium transition-all"
            style={{
              background: tab === id ? 'white' : 'transparent',
              color: 'var(--navy)',
              boxShadow: tab === id ? '0 1px 3px rgba(0,0,0,0.08)' : 'none',
              opacity: tab === id ? 1 : 0.6,
            }}>
            {label}
            {count > 0 && (
              <span className="text-xs px-1.5 py-0.5 rounded-full font-mono-jp"
                style={{
                  background: tab === id ? '#ede9e0' : 'rgba(34,48,77,0.1)',
                  color: 'var(--navy)',
                }}>
                {count}
              </span>
            )}
          </button>
        ))}
      </div>

      {/* ── 承認待ちタブ ── */}
      {tab === 'pending' && (
        pending.length === 0 ? (
          <div className="rounded-xl border p-8 text-center"
            style={{ background: 'var(--card)', borderColor: 'var(--ruled)' }}>
            <p className="text-sm opacity-50" style={{ color: 'var(--navy)' }}>承認待ちの提案はありません</p>
          </div>
        ) : (
          <div className="flex gap-4 h-full">
            {/* ① ベンチャー一覧（左） */}
            <div className="w-48 flex-shrink-0 space-y-1">
              <p className="text-xs font-medium opacity-50 mb-2 px-1" style={{ color: 'var(--navy)' }}>企業</p>
              {ventureList.map(({ venture, proposals }) => (
                <button key={venture.id}
                  onClick={() => setSelectedVId(venture.id)}
                  className="w-full text-left px-3 py-2.5 rounded-lg text-sm transition-all"
                  style={{
                    background: selectedVId === venture.id ? 'var(--navy)' : 'var(--card)',
                    color: selectedVId === venture.id ? 'white' : 'var(--navy)',
                    border: `1px solid ${selectedVId === venture.id ? 'transparent' : 'var(--ruled)'}`,
                  }}>
                  <div className="font-medium truncate text-xs">{venture.name}</div>
                  <div className="flex items-center gap-1 mt-0.5">
                    <span className="text-xs opacity-60">{proposals.length}件</span>
                    {proposals.some(p => p.has_conflict) && (
                      <AlertTriangle size={10} className="text-amber-500" />
                    )}
                  </div>
                </button>
              ))}
            </div>

            {/* ② 選択ベンチャーの提案一覧（右） */}
            <div className="flex-1 min-w-0">
              {!selected ? (
                <p className="text-sm opacity-50 p-4" style={{ color: 'var(--navy)' }}>企業を選択してください</p>
              ) : (
                <div className="space-y-3">
                  <p className="text-xs font-medium opacity-50 px-1" style={{ color: 'var(--navy)' }}>
                    {selected.venture.name} への投資家提案
                  </p>
                  {selectedProposals.map(p => {
                    const loading = loadingId === p.id;
                    return (
                      <div key={p.id} className="rounded-xl border overflow-hidden"
                        style={{ background: 'var(--card)', borderColor: 'var(--ruled)' }}>
                        <div className="p-4">
                          {/* ② 投資家 + スコア */}
                          <div className="flex items-center gap-3 mb-2">
                            <div className="w-7 h-7 rounded-full flex items-center justify-center text-white text-xs font-medium flex-shrink-0"
                              style={{ background: p.investors?.color ?? '#22304d' }}>
                              {(p.investors?.name ?? '?').slice(0, 1)}
                            </div>
                            <span className="font-medium text-sm flex-1" style={{ color: 'var(--navy)' }}>
                              {p.investors?.name}
                            </span>
                            {p.score !== null && (
                              <span className="text-xs font-mono px-2 py-0.5 rounded-full flex-shrink-0"
                                style={scoreStyle(p.score)}>
                                {p.score}pt
                              </span>
                            )}
                            {p.has_conflict && (
                              <span className="flex items-center gap-1 text-xs px-2 py-0.5 rounded"
                                style={{ background: '#fef3c7', color: '#b07d22' }}>
                                <AlertTriangle size={10} />代表予定と重複
                              </span>
                            )}
                          </div>

                          {/* ③ 枠情報 */}
                          {p.no_slot ? (
                            <div className="flex items-center gap-2 mt-1">
                              <p className="text-xs" style={{ color: '#c2342e' }}>空き枠なし</p>
                              <Link href="/sessions/new"
                                className="flex items-center gap-1 text-xs hover:underline"
                                style={{ color: '#2d5b8a' }}>
                                <Plus size={10} />商談会を追加
                                <ChevronRight size={10} />
                              </Link>
                            </div>
                          ) : p.slots ? (
                            <p className="font-mono-jp text-xs" style={{ color: 'var(--navy)', opacity: 0.65 }}>
                              {p.slots.sessions?.date
                                ? formatDate(p.slots.sessions.date, 'M月d日(EEE)')
                                : '—'}
                              &nbsp;{formatTime(p.slots.start_time)}–{formatTime(p.slots.end_time)}
                            </p>
                          ) : null}

                          {p.reason && (
                            <p className="text-xs mt-2 px-2 py-1 rounded"
                              style={{ background: 'rgba(45,91,138,0.06)', color: 'var(--navy)', opacity: 0.75 }}>
                              💡 {p.reason}
                            </p>
                          )}
                        </div>
                        <div className="border-t px-4 py-3" style={{ borderColor: 'var(--ruled)', background: 'var(--paper)' }}>
                          <ProposalActionButtons
                            proposalId={p.id}
                            loading={loading}
                            onAction={act => action(p.id, act)}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )
      )}

      {/* ── 見送りタブ ── */}
      {tab === 'declined' && (
        declined.length === 0 ? (
          <div className="rounded-xl border p-8 text-center"
            style={{ background: 'var(--card)', borderColor: 'var(--ruled)' }}>
            <p className="text-sm opacity-50" style={{ color: 'var(--navy)' }}>見送りにした提案はありません</p>
          </div>
        ) : (
          <div className="space-y-2">
            {declined.map(p => {
              const loading = loadingId === p.id;
              return (
                <div key={p.id} className="rounded-xl border p-4 flex items-center gap-4 flex-wrap"
                  style={{ background: 'var(--card)', borderColor: 'var(--ruled)' }}>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-medium text-sm" style={{ color: 'var(--navy)' }}>
                        {p.ventures?.name}
                      </span>
                      <span className="text-xs opacity-40" style={{ color: 'var(--navy)' }}>→</span>
                      <div className="flex items-center gap-1.5">
                        <div className="w-2 h-2 rounded-full" style={{ background: p.investors?.color ?? '#666' }} />
                        <span className="text-xs" style={{ color: 'var(--navy)' }}>{p.investors?.name}</span>
                      </div>
                    </div>
                    {p.slots?.sessions?.date && (
                      <p className="font-mono-jp text-xs mt-0.5 opacity-55" style={{ color: 'var(--navy)' }}>
                        {formatDate(p.slots.sessions.date, 'M月d日(EEE)')}
                        &nbsp;{formatTime(p.slots.start_time)}–{formatTime(p.slots.end_time)}
                      </p>
                    )}
                  </div>
                  <button onClick={() => action(p.id, 'restore')} disabled={loading}
                    className="flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-lg border flex-shrink-0 disabled:opacity-50"
                    style={{ borderColor: '#2d5b8a', color: '#2d5b8a' }}>
                    <RotateCcw size={11} />提案中に戻す
                  </button>
                </div>
              );
            })}
          </div>
        )
      )}
    </div>
  );
}
