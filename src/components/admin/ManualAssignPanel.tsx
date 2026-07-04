'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Search, CheckCircle, Video, MapPin } from 'lucide-react';
import { toast } from '@/components/ui/Toast';

interface SlotEntry {
  sessionId: string; slotId: string;
  startTime: string; endTime: string;
  isOnline: boolean; venue: string | null; zoomUrl: string | null;
}

interface AvailableInvestor {
  investor: {
    id: string; name: string; org: string | null;
    color: string | null; tags: string[] | null; mode_default: string;
  };
  slots: SlotEntry[];
  score: number | null;
  matchedTags: string[];
}

interface ConfirmState {
  investorId: string; investorName: string;
  slotId: string; startTime: string; endTime: string;
}

interface Props {
  ventureId: string;
  ventureName: string;
}

function scoreStyle(score: number | null): React.CSSProperties {
  if (score === null) return { background: '#e5e7eb', color: '#6b7280' };
  if (score >= 45) return { background: '#dcfce7', color: '#15803d' };
  if (score >= 15) return { background: '#dbeafe', color: '#1d4ed8' };
  return { background: '#f3f4f6', color: '#6b7280' };
}

const inp = "rounded-lg px-3 py-2 text-sm border outline-none focus:ring-2 focus:ring-blue-200";
const inpS = { background: 'var(--paper)', borderColor: 'var(--ruled)', color: 'var(--navy)' };

export default function ManualAssignPanel({ ventureId, ventureName }: Props) {
  const router = useRouter();
  const [date, setDate]           = useState(() => new Date().toISOString().slice(0, 10));
  const [startTime, setStartTime] = useState('');
  const [endTime, setEndTime]     = useState('');
  const [searching, setSearching] = useState(false);
  const [results, setResults]     = useState<AvailableInvestor[] | null>(null);
  const [confirming, setConfirming] = useState<ConfirmState | null>(null);
  const [assigning, setAssigning] = useState(false);

  async function search() {
    setSearching(true);
    setResults(null);
    setConfirming(null);
    const params = new URLSearchParams({ date, venture_id: ventureId });
    if (startTime) params.set('start_time', startTime);
    if (endTime)   params.set('end_time', endTime);
    const res = await fetch(`/api/admin/available-investors?${params}`);
    if (res.ok) { setResults(await res.json()); }
    else { toast('検索に失敗しました', 'error'); }
    setSearching(false);
  }

  async function assign() {
    if (!confirming) return;
    setAssigning(true);
    const res = await fetch('/api/admin/manual-assign', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ venture_id: ventureId, slot_id: confirming.slotId }),
    });
    if (res.ok) {
      toast(`${confirming.investorName} への割当を確定しました`);
      router.refresh();
    } else {
      const err = await res.json().catch(() => ({}));
      toast(err.error ?? '割当に失敗しました', 'error');
      setAssigning(false);
      setConfirming(null);
    }
  }

  return (
    <div className="space-y-4">
      {/* Search controls */}
      <div className="flex items-end gap-2 flex-wrap">
        <div>
          <label className="block text-xs font-medium mb-1 opacity-60" style={{ color: 'var(--navy)' }}>日付</label>
          <input type="date" value={date} onChange={e => setDate(e.target.value)}
            className={inp} style={inpS} />
        </div>
        <div>
          <label className="block text-xs font-medium mb-1 opacity-60" style={{ color: 'var(--navy)' }}>開始（任意）</label>
          <input type="time" value={startTime} onChange={e => setStartTime(e.target.value)}
            className={inp} style={inpS} />
        </div>
        <div>
          <label className="block text-xs font-medium mb-1 opacity-60" style={{ color: 'var(--navy)' }}>終了（任意）</label>
          <input type="time" value={endTime} onChange={e => setEndTime(e.target.value)}
            className={inp} style={inpS} />
        </div>
        <button onClick={search} disabled={searching || !date}
          className="flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium text-white disabled:opacity-40"
          style={{ background: 'var(--navy)' }}>
          <Search size={14} />{searching ? '検索中…' : '空き投資家を検索'}
        </button>
      </div>

      {/* Results */}
      {results !== null && (
        results.length === 0 ? (
          <p className="text-sm py-4 text-center rounded-xl border"
            style={{ color: 'var(--navy)', opacity: 0.5, borderColor: 'var(--ruled)', background: 'var(--card)' }}>
            条件に合う空き枠が見つかりませんでした
          </p>
        ) : (
          <div className="space-y-3">
            <p className="text-xs font-medium opacity-60" style={{ color: 'var(--navy)' }}>
              {results.length}名の投資家に空き枠があります
            </p>
            {results.map(({ investor, slots, score, matchedTags }) => (
              <div key={investor.id} className="rounded-xl border p-4"
                style={{ background: 'white', borderColor: 'var(--ruled)' }}>

                {/* Investor header */}
                <div className="flex items-center gap-3 mb-3">
                  <div className="w-8 h-8 rounded-full flex items-center justify-center text-white text-xs font-medium flex-shrink-0"
                    style={{ background: investor.color ?? '#22304d' }}>
                    {investor.name.slice(0, 1)}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-sm" style={{ color: 'var(--navy)' }}>{investor.name}</p>
                    {investor.org && (
                      <p className="text-xs opacity-60" style={{ color: 'var(--navy)' }}>{investor.org}</p>
                    )}
                  </div>
                  {score !== null && (
                    <span className="text-xs font-mono px-2 py-0.5 rounded-full flex-shrink-0"
                      style={scoreStyle(score)}>
                      {score}pt
                    </span>
                  )}
                </div>

                {/* Tags */}
                {(investor.tags ?? []).length > 0 && (
                  <div className="flex flex-wrap gap-1 mb-3">
                    {(investor.tags ?? []).map(tag => (
                      <span key={tag} className="text-xs px-2 py-0.5 rounded-full"
                        style={{
                          background: matchedTags.includes(tag) ? '#dbeafe' : '#f3f4f6',
                          color:      matchedTags.includes(tag) ? '#1e40af' : '#6b7280',
                        }}>
                        {tag}
                      </span>
                    ))}
                  </div>
                )}

                {/* Slot chips */}
                <div className="flex flex-wrap gap-2">
                  {slots.map(sl => {
                    const isThis = confirming?.slotId === sl.slotId;
                    return (
                      <div key={sl.slotId} className="flex items-center gap-2">
                        {isThis ? (
                          <>
                            <span className="text-xs px-2 py-1.5 rounded-lg border font-mono"
                              style={{ background: '#eff6ff', borderColor: '#93c5fd', color: '#1d4ed8' }}>
                              {sl.startTime.slice(0, 5)}–{sl.endTime.slice(0, 5)}
                            </span>
                            <button onClick={assign} disabled={assigning}
                              className="flex items-center gap-1 text-xs px-3 py-1.5 rounded-lg text-white disabled:opacity-40"
                              style={{ background: '#2e7d5b' }}>
                              <CheckCircle size={11} />
                              {assigning ? '割当中…' : 'この枠で確定'}
                            </button>
                            <button onClick={() => setConfirming(null)}
                              className="text-xs px-2 py-1.5 rounded-lg border"
                              style={{ borderColor: 'var(--ruled)', color: 'var(--navy)' }}>
                              ✕
                            </button>
                          </>
                        ) : (
                          <button
                            onClick={() => setConfirming({
                              investorId:   investor.id,
                              investorName: investor.name,
                              slotId:       sl.slotId,
                              startTime:    sl.startTime,
                              endTime:      sl.endTime,
                            })}
                            disabled={!!confirming}
                            className="flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-lg border font-mono hover:bg-blue-50 hover:border-blue-300 transition-colors disabled:opacity-40"
                            style={{ borderColor: 'var(--ruled)', color: 'var(--navy)' }}>
                            {sl.isOnline
                              ? <Video size={10} className="text-blue-500" />
                              : sl.venue ? <MapPin size={10} /> : null}
                            {sl.startTime.slice(0, 5)}–{sl.endTime.slice(0, 5)}
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>

                {/* Confirm hint */}
                {confirming?.investorId === investor.id && (
                  <p className="text-xs mt-2.5 px-1" style={{ color: '#1d4ed8' }}>
                    「{confirming.startTime.slice(0, 5)}–{confirming.endTime.slice(0, 5)}」の枠に
                    「{ventureName}」を割当てます。「この枠で確定」を押してください。
                  </p>
                )}
              </div>
            ))}
          </div>
        )
      )}
    </div>
  );
}
