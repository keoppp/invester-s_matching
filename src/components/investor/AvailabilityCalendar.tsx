'use client';

import { useState, useEffect, useCallback } from 'react';
import {
  format, startOfMonth, endOfMonth, startOfWeek, addDays,
  addMonths, subMonths, getDaysInMonth, parseISO,
} from 'date-fns';
import { ja } from 'date-fns/locale';
import { ChevronLeft, ChevronRight, Plus, Trash2, Copy, CalendarDays, X, RotateCcw } from 'lucide-react';

const DOW_LABELS = ['月', '火', '水', '木', '金', '土', '日'];

interface Session {
  id: string;
  date: string;
  start_time: string;
  end_time: string;
  is_online: boolean;
  slots?: { id: string; status: string; venture_id: string | null }[];
}

interface Props {
  token: string;
  slotMinutes: number;
}

type Panel = null | 'day' | 'bulk_weekday' | 'copy_month';

export default function AvailabilityCalendar({ token, slotMinutes }: Props) {
  const [anchor, setAnchor]       = useState(new Date());
  const [sessions, setSessions]   = useState<Session[]>([]);
  const [loading, setLoading]     = useState(false);
  const [panel, setPanel]         = useState<Panel>(null);
  const [selectedDay, setSelectedDay] = useState<string>('');

  // Add form
  const [addStart, setAddStart] = useState('09:00');
  const [addEnd,   setAddEnd]   = useState('12:00');
  const [adding,   setAdding]   = useState(false);
  const [addError, setAddError] = useState('');

  // Bulk weekday form
  const [bwDay,    setBwDay]   = useState(1);  // Monday
  const [bwStart,  setBwStart] = useState('09:00');
  const [bwEnd,    setBwEnd]   = useState('12:00');
  const [bwBusy,   setBwBusy]  = useState(false);
  const [bwResult, setBwResult] = useState('');

  // Copy day form (shown inline in day panel)
  const [copyTarget, setCopyTarget] = useState('');
  const [copyBusy,   setCopyBusy]   = useState(false);

  const month = format(anchor, 'yyyy-MM');
  const today = format(new Date(), 'yyyy-MM-dd');

  const fetchSessions = useCallback(async () => {
    setLoading(true);
    const res = await fetch(`/api/investor/${token}/availability?month=${month}`);
    if (res.ok) setSessions(await res.json());
    setLoading(false);
  }, [token, month]);

  useEffect(() => { fetchSessions(); }, [fetchSessions]);

  // Group by date
  const byDate: Record<string, Session[]> = {};
  for (const s of sessions) (byDate[s.date] ??= []).push(s);

  // Calendar grid
  const gridStart = startOfWeek(startOfMonth(anchor), { weekStartsOn: 1 });
  const weeks: Date[][] = [];
  let cur = gridStart;
  while (cur <= endOfMonth(anchor) || weeks.length < 4) {
    weeks.push(Array.from({ length: 7 }, (_, i) => addDays(cur, i)));
    cur = addDays(cur, 7);
    if (cur > endOfMonth(anchor) && weeks.length >= 5) break;
  }

  const monthStart = startOfMonth(anchor);
  const monthEnd   = endOfMonth(anchor);

  async function callApi(body: object) {
    const res = await fetch(`/api/investor/${token}/availability`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
    });
    return res;
  }

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    setAddError('');
    if (addStart >= addEnd) { setAddError('終了時刻は開始時刻より後にしてください'); return; }
    setAdding(true);
    const res = await callApi({ type: 'add', date: selectedDay, start_time: addStart, end_time: addEnd });
    if (res.ok) { await fetchSessions(); setAddStart('09:00'); setAddEnd('12:00'); }
    else { const j = await res.json(); setAddError(j.error ?? '追加に失敗しました'); }
    setAdding(false);
  }

  async function handleDelete(sessionId: string) {
    const res = await callApi({ type: 'delete', session_id: sessionId });
    if (res.ok) { await fetchSessions(); }
    else { const j = await res.json(); alert(j.error ?? '削除に失敗しました'); }
  }

  async function handleCopyDay(sessionId: string) {
    if (!copyTarget) return;
    setCopyBusy(true);
    const res = await callApi({ type: 'copy_day', session_id: sessionId, to_date: copyTarget });
    if (res.ok) { await fetchSessions(); setCopyTarget(''); }
    else { const j = await res.json(); alert(j.error ?? 'コピーに失敗しました'); }
    setCopyBusy(false);
  }

  async function handleBulkWeekday(e: React.FormEvent) {
    e.preventDefault();
    setBwBusy(true);
    setBwResult('');
    const res = await callApi({ type: 'bulk_weekday', weekday: bwDay, start_time: bwStart, end_time: bwEnd, month });
    if (res.ok) {
      const j = await res.json();
      setBwResult(`${j.count}日分の日程を登録しました`);
      await fetchSessions();
    }
    setBwBusy(false);
  }

  async function handleCopyMonth() {
    const prevMonth = format(subMonths(anchor, 1), 'yyyy-MM');
    const res = await callApi({ type: 'copy_month', from_month: prevMonth, to_month: month });
    if (res.ok) {
      const j = await res.json();
      alert(`${j.count}件の日程をコピーしました`);
      await fetchSessions();
    }
    setPanel(null);
  }

  function hasBooking(s: Session) {
    return (s.slots ?? []).some(sl => ['仮予約', '確定', '照合済み'].includes(sl.status));
  }

  const dayPanelSessions = selectedDay ? (byDate[selectedDay] ?? []) : [];

  return (
    <div>
      {/* Toolbar */}
      <div className="flex items-center justify-between mb-4 flex-wrap gap-2">
        <div className="flex items-center gap-2">
          <button onClick={() => setAnchor(subMonths(anchor, 1))}
            className="p-2 rounded-lg border hover:bg-gray-50" style={{ borderColor: '#e0ddd3' }}>
            <ChevronLeft size={16} style={{ color: '#22304d' }} />
          </button>
          <span className="font-heading text-lg w-32 text-center" style={{ color: '#22304d' }}>
            {format(anchor, 'yyyy年M月', { locale: ja })}
          </span>
          <button onClick={() => setAnchor(addMonths(anchor, 1))}
            className="p-2 rounded-lg border hover:bg-gray-50" style={{ borderColor: '#e0ddd3' }}>
            <ChevronRight size={16} style={{ color: '#22304d' }} />
          </button>
        </div>
        <div className="flex gap-2 flex-wrap">
          <button onClick={() => { setPanel('bulk_weekday'); setBwResult(''); }}
            className="flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-lg border"
            style={{ borderColor: '#e0ddd3', color: '#22304d' }}>
            <CalendarDays size={13} />曜日一括設定
          </button>
          <button onClick={() => setPanel('copy_month')}
            className="flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-lg border"
            style={{ borderColor: '#e0ddd3', color: '#22304d' }}>
            <RotateCcw size={13} />前月コピー
          </button>
        </div>
      </div>

      {/* Bulk weekday panel */}
      {panel === 'bulk_weekday' && (
        <div className="rounded-xl border p-4 mb-4" style={{ background: 'white', borderColor: '#e0ddd3' }}>
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-medium" style={{ color: '#22304d' }}>曜日一括設定</h3>
            <button onClick={() => setPanel(null)}><X size={16} style={{ color: '#22304d' }} /></button>
          </div>
          <form onSubmit={handleBulkWeekday} className="flex flex-wrap items-end gap-3">
            <div>
              <label className="block text-xs mb-1 opacity-60" style={{ color: '#22304d' }}>曜日</label>
              <select value={bwDay} onChange={e => setBwDay(+e.target.value)}
                className="rounded-lg px-2 py-2 text-sm border" style={{ borderColor: '#e0ddd3', color: '#22304d', background: 'white' }}>
                {DOW_LABELS.map((d, i) => <option key={i} value={(i + 1) % 7}>{d}曜日</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs mb-1 opacity-60" style={{ color: '#22304d' }}>開始</label>
              <input type="time" value={bwStart} onChange={e => setBwStart(e.target.value)}
                className="rounded-lg px-2 py-2 text-sm border font-mono-jp" style={{ borderColor: '#e0ddd3', color: '#22304d', background: 'white' }} />
            </div>
            <div>
              <label className="block text-xs mb-1 opacity-60" style={{ color: '#22304d' }}>終了</label>
              <input type="time" value={bwEnd} onChange={e => setBwEnd(e.target.value)}
                className="rounded-lg px-2 py-2 text-sm border font-mono-jp" style={{ borderColor: '#e0ddd3', color: '#22304d', background: 'white' }} />
            </div>
            <button type="submit" disabled={bwBusy}
              className="text-sm px-4 py-2 rounded-lg text-white disabled:opacity-50"
              style={{ background: '#22304d' }}>
              {bwBusy ? '登録中…' : '一括登録'}
            </button>
          </form>
          {bwResult && <p className="text-xs mt-2 text-green-700">{bwResult}</p>}
        </div>
      )}

      {/* Copy month confirm */}
      {panel === 'copy_month' && (
        <div className="rounded-xl border p-4 mb-4" style={{ background: 'white', borderColor: '#e0ddd3' }}>
          <div className="flex items-center justify-between mb-2">
            <h3 className="text-sm font-medium" style={{ color: '#22304d' }}>前月コピー</h3>
            <button onClick={() => setPanel(null)}><X size={16} style={{ color: '#22304d' }} /></button>
          </div>
          <p className="text-sm mb-3" style={{ color: '#22304d', opacity: 0.7 }}>
            {format(subMonths(anchor, 1), 'M月')}の日程を{format(anchor, 'M月')}にコピーします。既存の日程は残ります。
          </p>
          <div className="flex gap-2">
            <button onClick={handleCopyMonth}
              className="text-sm px-4 py-2 rounded-lg text-white"
              style={{ background: '#22304d' }}>
              コピーする
            </button>
            <button onClick={() => setPanel(null)}
              className="text-sm px-4 py-2 rounded-lg border"
              style={{ borderColor: '#e0ddd3', color: '#22304d' }}>
              キャンセル
            </button>
          </div>
        </div>
      )}

      {/* Calendar grid + side panel */}
      <div className={`flex gap-4 ${selectedDay ? 'flex-col md:flex-row' : ''}`}>
        {/* Calendar */}
        <div className="flex-1 min-w-0">
          <div className="rounded-xl border overflow-hidden" style={{ borderColor: '#e0ddd3' }}>
            {/* Day headers */}
            <div className="grid border-b" style={{ gridTemplateColumns: 'repeat(7, 1fr)', borderColor: '#e0ddd3' }}>
              {DOW_LABELS.map((d, i) => (
                <div key={d} className="p-2 text-center text-xs font-medium border-r last:border-0"
                  style={{ borderColor: '#e0ddd3', background: '#f8f7f4', color: i >= 5 ? '#c2342e' : '#22304d' }}>
                  {d}
                </div>
              ))}
            </div>
            {/* Weeks */}
            {weeks.map((week, wi) => (
              <div key={wi} className="grid border-b last:border-0" style={{ gridTemplateColumns: 'repeat(7, 1fr)', borderColor: '#e0ddd3', minHeight: 80 }}>
                {week.map((day, di) => {
                  const ds = format(day, 'yyyy-MM-dd');
                  const inMonth = day >= monthStart && day <= monthEnd;
                  const isToday = ds === today;
                  const isSelected = ds === selectedDay;
                  const daySess = byDate[ds] ?? [];
                  return (
                    <div key={di}
                      onClick={() => { if (inMonth) { setSelectedDay(ds); setPanel('day'); setAddError(''); } }}
                      className="border-r last:border-0 p-1 cursor-pointer hover:bg-blue-50 transition-colors"
                      style={{
                        borderColor: '#e0ddd3',
                        opacity: inMonth ? 1 : 0.25,
                        background: isSelected ? '#eff6ff' : isToday ? 'rgba(34,48,77,0.04)' : 'white',
                        cursor: inMonth ? 'pointer' : 'default',
                      }}>
                      <div className={`text-xs w-6 h-6 rounded-full flex items-center justify-center mb-0.5 font-mono-jp ${isToday ? 'font-bold text-white' : ''}`}
                        style={{
                          background: isToday ? '#22304d' : 'transparent',
                          color: isToday ? 'white' : di >= 5 ? '#c2342e' : '#22304d',
                        }}>
                        {format(day, 'd')}
                      </div>
                      <div className="space-y-0.5">
                        {daySess.map(s => (
                          <div key={s.id}
                            className="rounded px-1 text-white truncate"
                            style={{
                              fontSize: 9,
                              background: hasBooking(s) ? '#2e7d5b' : '#2d5b8a',
                              lineHeight: '1.5',
                            }}>
                            {s.start_time.slice(0, 5)}–{s.end_time.slice(0, 5)}
                          </div>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            ))}
          </div>
          {/* Legend */}
          <div className="flex gap-4 mt-2 text-xs opacity-60" style={{ color: '#22304d' }}>
            <span className="flex items-center gap-1"><span className="w-3 h-3 rounded inline-block" style={{ background: '#2d5b8a' }} />空き</span>
            <span className="flex items-center gap-1"><span className="w-3 h-3 rounded inline-block" style={{ background: '#2e7d5b' }} />予約あり</span>
            {loading && <span>読み込み中…</span>}
          </div>
        </div>

        {/* Day side panel */}
        {selectedDay && panel === 'day' && (
          <div className="md:w-72 flex-shrink-0">
            <div className="rounded-xl border p-4" style={{ background: 'white', borderColor: '#e0ddd3' }}>
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-sm font-semibold" style={{ color: '#22304d' }}>
                  {format(parseISO(selectedDay), 'M月d日(EEE)', { locale: ja })}
                </h3>
                <button onClick={() => { setSelectedDay(''); setPanel(null); }}>
                  <X size={16} style={{ color: '#22304d' }} />
                </button>
              </div>

              {/* Existing sessions */}
              {dayPanelSessions.length > 0 ? (
                <div className="space-y-2 mb-4">
                  {dayPanelSessions.map(s => (
                    <div key={s.id} className="rounded-lg border p-2.5" style={{ borderColor: '#e0ddd3' }}>
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-mono-jp font-medium" style={{ color: '#22304d' }}>
                          {s.start_time.slice(0, 5)}–{s.end_time.slice(0, 5)}
                        </span>
                        <div className="flex items-center gap-1">
                          {hasBooking(s) ? (
                            <span className="text-xs px-1.5 py-0.5 rounded" style={{ background: '#d1fae5', color: '#065f46' }}>予約あり</span>
                          ) : (
                            <button onClick={() => handleDelete(s.id)}
                              className="p-1 rounded hover:bg-red-50 text-red-400">
                              <Trash2 size={13} />
                            </button>
                          )}
                        </div>
                      </div>
                      {/* Copy to other day */}
                      <div className="mt-2 flex items-center gap-1">
                        <Copy size={11} style={{ color: '#22304d', opacity: 0.4 }} />
                        <input type="date" value={copyTarget} onChange={e => setCopyTarget(e.target.value)}
                          className="flex-1 text-xs rounded px-1.5 py-1 border font-mono-jp"
                          style={{ borderColor: '#e0ddd3', color: '#22304d' }} />
                        <button onClick={() => handleCopyDay(s.id)} disabled={!copyTarget || copyBusy}
                          className="text-xs px-2 py-1 rounded border disabled:opacity-40"
                          style={{ borderColor: '#2d5b8a', color: '#2d5b8a' }}>
                          {copyBusy ? '…' : 'コピー'}
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs opacity-40 mb-4 text-center py-3" style={{ color: '#22304d' }}>この日の日程はありません</p>
              )}

              {/* Add form */}
              <form onSubmit={handleAdd} className="border-t pt-3" style={{ borderColor: '#e0ddd3' }}>
                <p className="text-xs font-medium mb-2" style={{ color: '#22304d' }}>時間帯を追加</p>
                <div className="flex items-center gap-2 mb-2">
                  <input type="time" value={addStart} onChange={e => setAddStart(e.target.value)}
                    className="flex-1 rounded-lg px-2 py-2 text-sm border font-mono-jp"
                    style={{ borderColor: '#e0ddd3', color: '#22304d' }} required />
                  <span className="text-xs opacity-40" style={{ color: '#22304d' }}>〜</span>
                  <input type="time" value={addEnd} onChange={e => setAddEnd(e.target.value)}
                    className="flex-1 rounded-lg px-2 py-2 text-sm border font-mono-jp"
                    style={{ borderColor: '#e0ddd3', color: '#22304d' }} required />
                </div>
                {addError && <p className="text-xs text-red-600 mb-2">{addError}</p>}
                <p className="text-xs opacity-40 mb-2" style={{ color: '#22304d' }}>
                  ※ {slotMinutes}分枠が自動生成されます
                </p>
                <button type="submit" disabled={adding}
                  className="w-full flex items-center justify-center gap-1.5 text-sm py-2 rounded-lg text-white disabled:opacity-50"
                  style={{ background: '#22304d' }}>
                  <Plus size={14} />{adding ? '追加中…' : '追加する'}
                </button>
              </form>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
