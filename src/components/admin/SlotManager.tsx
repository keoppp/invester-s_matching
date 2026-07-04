'use client';

import { useState, useEffect } from 'react';
import { createClient } from '@/lib/supabase/client';
import { formatTime } from '@/lib/utils';
import { SlotBadge } from '@/components/ui/Badge';
import { toast } from '@/components/ui/Toast';
import { Search, X, CheckCircle } from 'lucide-react';
import type { Venture } from '@/lib/types';

interface Props {
  sessionId: string;
  initialSlots: any[];
  investorColor?: string;
  investorId?: string;
  sessionDate?: string;
}

export default function SlotManager({ sessionId, initialSlots, investorColor, investorId, sessionDate }: Props) {
  const supabase = createClient();
  const [slots, setSlots]           = useState(initialSlots);
  const [ventures, setVentures]     = useState<Pick<Venture, 'id' | 'name' | 'contact_name' | 'status'>[]>([]);
  const [assigningSlot, setAssigningSlot] = useState<string | null>(null);
  const [search, setSearch]         = useState('');

  useEffect(() => {
    supabase.from('ventures')
      .select('id, name, contact_name, status')
      .in('status', ['未対応', '提案待ち'])
      .order('name')
      .then(({ data }) => setVentures(data ?? []));
  }, []);

  const filtered = ventures.filter(v =>
    v.name.toLowerCase().includes(search.toLowerCase()) ||
    (v.contact_name ?? '').toLowerCase().includes(search.toLowerCase())
  );

  async function assignVenture(slotId: string, ventureId: string, contactName: string) {
    const slot = slots.find(s => s.id === slotId);
    const conflict = slots.find(s =>
      s.id !== slotId &&
      s.venture_id === ventureId &&
      s.start_time < slot?.end_time &&
      s.end_time > slot?.start_time
    );
    if (conflict) {
      toast(`${contactName} はこの商談会の別の枠に既に割り当てられています`, 'error');
      return;
    }

    const { error } = await supabase
      .from('slots')
      .update({ venture_id: ventureId, contact_name: contactName, status: '仮予約' })
      .eq('id', slotId);

    if (error) { toast('割り当てに失敗しました', 'error'); return; }

    setSlots(prev => prev.map(s => s.id === slotId
      ? { ...s, venture_id: ventureId, contact_name: contactName, status: '仮予約',
          ventures: ventures.find(v => v.id === ventureId) }
      : s
    ));
    setAssigningSlot(null);
    setSearch('');
    toast('企業を割り当てました');
  }

  async function removeVenture(slotId: string) {
    const { error } = await supabase
      .from('slots')
      .update({ venture_id: null, contact_name: null, status: '空き' })
      .eq('id', slotId);
    if (error) { toast('解除に失敗しました', 'error'); return; }
    setSlots(prev => prev.map(s => s.id === slotId
      ? { ...s, venture_id: null, contact_name: null, status: '空き', ventures: null }
      : s
    ));
    toast('割り当てを解除しました');
  }

  async function updateStatus(slotId: string, status: string) {
    const { error } = await supabase.from('slots').update({ status }).eq('id', slotId);
    if (error) { toast('更新に失敗しました', 'error'); return; }

    if (status === '確定') {
      const slot = slots.find(s => s.id === slotId);
      if (slot?.venture_id && investorId && sessionDate) {
        await supabase.from('meetings').upsert({
          slot_id: slotId,
          venture_id: slot.venture_id,
          investor_id: investorId,
          scheduled_at: `${sessionDate}T${slot.start_time}`,
          status: '確定',
        }, { onConflict: 'slot_id' });
      }
    }
    if (status === '照合済み') {
      await supabase.from('meetings').update({ status: '照合済み' }).eq('slot_id', slotId);
    }

    setSlots(prev => prev.map(s => s.id === slotId ? { ...s, status } : s));
    toast(`「${status}」に変更しました`);
  }

  return (
    <div>
      {/* Column header */}
      <div className="grid grid-cols-[90px_1fr_80px_auto] gap-3 px-3 pb-2 text-xs font-medium opacity-50"
        style={{ color: 'var(--navy)' }}>
        <span>時刻</span>
        <span>企業 / 担当者</span>
        <span>ステータス</span>
        <span />
      </div>

      <div className="space-y-1.5">
        {slots.map((slot: any) => (
          <div key={slot.id} className="rounded-xl border overflow-hidden"
            style={{ background: 'var(--card)', borderColor: 'var(--ruled)' }}>

            {/* Main row */}
            <div className="grid grid-cols-[90px_1fr_80px_auto] gap-3 items-center p-3">
              {/* Time */}
              <div className="font-mono-jp text-sm font-medium" style={{ color: 'var(--navy)' }}>
                {formatTime(slot.start_time)}<br />
                <span className="text-xs opacity-50">–{formatTime(slot.end_time)}</span>
              </div>

              {/* Venture */}
              <div className="min-w-0">
                {slot.venture_id ? (
                  <>
                    <p className="text-sm font-medium truncate" style={{ color: 'var(--navy)' }}>
                      {slot.ventures?.name ?? slot.contact_name ?? '—'}
                    </p>
                    <p className="text-xs truncate opacity-60" style={{ color: 'var(--navy)' }}>
                      {slot.contact_name}
                    </p>
                  </>
                ) : (
                  <span className="text-sm opacity-35" style={{ color: 'var(--navy)' }}>未割当</span>
                )}
              </div>

              {/* Status */}
              <div>
                <SlotBadge status={slot.status} />
              </div>

              {/* Actions */}
              <div className="flex items-center gap-1 flex-shrink-0">
                {slot.venture_id ? (
                  <>
                    {slot.status === '仮予約' && (
                      <button onClick={() => updateStatus(slot.id, '確定')}
                        className="flex items-center gap-1 text-xs px-2.5 py-1.5 rounded-lg text-white"
                        style={{ background: '#2e7d5b' }}>
                        <CheckCircle size={11} />確定
                      </button>
                    )}
                    {slot.status === '確定' && (
                      <button onClick={() => updateStatus(slot.id, '照合済み')}
                        className="text-xs px-2.5 py-1.5 rounded-lg border"
                        style={{ borderColor: '#2e7d5b', color: '#2e7d5b' }}>
                        照合済
                      </button>
                    )}
                    <button onClick={() => removeVenture(slot.id)}
                      className="p-1.5 rounded-lg hover:bg-red-50 text-gray-400 hover:text-red-500 transition-colors"
                      title="割当を解除">
                      <X size={13} />
                    </button>
                  </>
                ) : (
                  <button onClick={() => setAssigningSlot(assigningSlot === slot.id ? null : slot.id)}
                    className="text-xs px-3 py-1.5 rounded-lg text-white"
                    style={{ background: investorColor ?? '#2d5b8a' }}>
                    割当
                  </button>
                )}
              </div>
            </div>

            {/* Inline venture search */}
            {assigningSlot === slot.id && (
              <div className="border-t p-3 space-y-2"
                style={{ borderColor: 'var(--ruled)', background: 'var(--paper)' }}>
                <div className="relative">
                  <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 opacity-40"
                    style={{ color: 'var(--navy)' }} />
                  <input autoFocus type="text" value={search}
                    onChange={e => setSearch(e.target.value)}
                    placeholder="企業名・担当者名で検索…"
                    className="w-full pl-8 pr-3 py-2 rounded-lg text-sm border outline-none focus:ring-2 focus:ring-blue-200"
                    style={{ background: 'var(--card)', borderColor: 'var(--ruled)', color: 'var(--navy)' }} />
                </div>
                <div className="max-h-52 overflow-y-auto space-y-0.5">
                  {filtered.length === 0 ? (
                    <p className="text-xs text-center py-3 opacity-50" style={{ color: 'var(--navy)' }}>
                      該当する企業が見つかりません
                    </p>
                  ) : filtered.map(v => (
                    <button key={v.id}
                      onClick={() => assignVenture(slot.id, v.id, v.contact_name ?? '')}
                      className="w-full text-left px-3 py-2 rounded-lg text-sm hover:bg-gray-100 flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <span className="font-medium block truncate" style={{ color: 'var(--navy)' }}>{v.name}</span>
                        <span className="text-xs opacity-60" style={{ color: 'var(--navy)' }}>{v.contact_name}</span>
                      </div>
                      <span className={`text-xs px-1.5 py-0.5 rounded flex-shrink-0 ${
                        v.status === '提案待ち' ? 'bg-amber-100 text-amber-800' : 'bg-gray-100 text-gray-600'
                      }`}>{v.status}</span>
                    </button>
                  ))}
                </div>
                <button onClick={() => { setAssigningSlot(null); setSearch(''); }}
                  className="w-full text-xs text-center py-1 opacity-50 hover:opacity-75"
                  style={{ color: 'var(--navy)' }}>
                  キャンセル
                </button>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
