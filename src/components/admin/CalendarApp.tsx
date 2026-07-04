'use client';

import { useState, useEffect, useCallback, useMemo } from 'react';
import { createClient } from '@/lib/supabase/client';
import { toast } from '@/components/ui/Toast';
import {
  format, addDays, addWeeks, subWeeks, startOfWeek,
  addMonths, subMonths, startOfMonth, endOfMonth,
} from 'date-fns';
import { ChevronLeft, ChevronRight, Plus, X, LayoutGrid, Columns3, Search } from 'lucide-react';
import type { OwnEvent, Investor } from '@/lib/types';

const HOUR_HEIGHT = 72;
const START_HOUR = 7;
const END_HOUR = 22;
const TOTAL_HEIGHT = (END_HOUR - START_HOUR) * HOUR_HEIGHT;
const HOURS = Array.from({ length: END_HOUR - START_HOUR }, (_, i) => START_HOUR + i);

function timeToTop(t: string): number {
  const [h, m] = t.split(':').map(Number);
  return ((h - START_HOUR) * 60 + m) / 60 * HOUR_HEIGHT;
}

function timeToPx(s: string, e: string): number {
  const [sh, sm] = s.split(':').map(Number);
  const [eh, em] = e.split(':').map(Number);
  return ((eh * 60 + em) - (sh * 60 + sm)) / 60 * HOUR_HEIGHT;
}

type ViewMode = 'week' | 'month';

interface FormState {
  label: string;
  date: string;
  is_all_day: boolean;
  start_time: string;
  end_time: string;
}

const EMPTY_FORM: FormState = { label: '', date: '', is_all_day: false, start_time: '09:00', end_time: '10:00' };

interface CalendarAppProps {
  investorId?: string;
  investorName?: string;
  investorColor?: string;
  heightStyle?: string;
}

export default function CalendarApp({ investorId, investorName, investorColor, heightStyle }: CalendarAppProps = {}) {
  const perInvestor = !!investorId;
  const supabase = createClient();
  const [view, setView] = useState<ViewMode>('week');
  const [anchor, setAnchor] = useState(new Date());
  const [ownEvents, setOwnEvents] = useState<OwnEvent[]>([]);
  const [sessions, setSessions] = useState<any[]>([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingEvent, setEditingEvent] = useState<OwnEvent | null>(null);
  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  // Non-per-investor state
  const [investors, setInvestors] = useState<Pick<Investor, 'id' | 'name' | 'color'>[]>([]);
  const [selectedInvestorIds, setSelectedInvestorIds] = useState<Set<string>>(new Set());
  const [invQuery, setInvQuery] = useState('');

  const weekStart = startOfWeek(anchor, { weekStartsOn: 1 });
  const weekDays = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i));
  const today = format(new Date(), 'yyyy-MM-dd');

  const sortedInvestors = useMemo(
    () => [...investors].sort((a, b) => a.name.localeCompare(b.name, 'ja')),
    [investors]
  );
  const displayedInvestors = invQuery.trim()
    ? sortedInvestors.filter(inv => inv.name.includes(invQuery.trim()))
    : sortedInvestors;

  const visibleSessions = selectedInvestorIds.size === 0
    ? sessions
    : sessions.filter(s => selectedInvestorIds.has(s.investor_id));

  // Compute fetch range (week or full month grid)
  const rangeStart = view === 'week'
    ? format(weekStart, 'yyyy-MM-dd')
    : format(startOfWeek(startOfMonth(anchor), { weekStartsOn: 1 }), 'yyyy-MM-dd');
  const rangeEnd = view === 'week'
    ? format(addDays(weekStart, 6), 'yyyy-MM-dd')
    : format(addDays(startOfWeek(endOfMonth(anchor), { weekStartsOn: 1 }), 6), 'yyyy-MM-dd');

  const fetchData = useCallback(async () => {
    let sessQ = supabase.from('sessions')
      .select('*, investors(id, name, color), slots(id, status, venture_id)')
      .gte('date', rangeStart).lte('date', rangeEnd).order('start_time');
    if (investorId) sessQ = sessQ.eq('investor_id', investorId);

    if (perInvestor) {
      const { data } = await sessQ;
      setSessions(data ?? []);
    } else {
      const [evRes, sessRes, invRes] = await Promise.all([
        supabase.from('own_events').select('*').gte('date', rangeStart).lte('date', rangeEnd),
        sessQ,
        supabase.from('investors').select('id, name, color').eq('is_active', true).order('name'),
      ]);
      setOwnEvents((evRes.data ?? []) as OwnEvent[]);
      setSessions(sessRes.data ?? []);
      setInvestors(invRes.data ?? []);
    }
  }, [rangeStart, rangeEnd, investorId, perInvestor]);

  useEffect(() => { fetchData(); }, [fetchData]);

  function toggleInvestor(id: string) {
    setSelectedInvestorIds(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id); else next.add(id);
      return next;
    });
  }

  function openAdd(defaultDate?: string) {
    setEditingEvent(null);
    setForm({ ...EMPTY_FORM, date: defaultDate ?? today });
    setModalOpen(true);
  }

  function openEdit(ev: OwnEvent) {
    setEditingEvent(ev);
    setForm({
      label: ev.label,
      date: ev.date,
      is_all_day: ev.is_all_day,
      start_time: ev.start_time?.slice(0, 5) ?? '09:00',
      end_time: ev.end_time?.slice(0, 5) ?? '10:00',
    });
    setModalOpen(true);
  }

  async function saveEvent(e: React.FormEvent) {
    e.preventDefault();
    if (!form.label || !form.date) return;
    setSaving(true);
    const payload = {
      label: form.label,
      date: form.date,
      is_all_day: form.is_all_day,
      start_time: form.is_all_day ? null : form.start_time,
      end_time: form.is_all_day ? null : form.end_time,
      source: '手動' as const,
      busy: true,
    };
    const { error } = editingEvent
      ? await supabase.from('own_events').update(payload).eq('id', editingEvent.id)
      : await supabase.from('own_events').insert(payload);
    if (error) { toast('保存に失敗しました', 'error'); }
    else { toast(editingEvent ? '予定を更新しました' : '予定を追加しました'); setModalOpen(false); await fetchData(); }
    setSaving(false);
  }

  async function deleteEvent() {
    if (!editingEvent) return;
    const { error } = await supabase.from('own_events').delete().eq('id', editingEvent.id);
    if (error) { toast('削除に失敗しました', 'error'); }
    else { toast('予定を削除しました'); setModalOpen(false); await fetchData(); }
  }

  // Group by date
  const eventsByDate: Record<string, OwnEvent[]> = {};
  for (const ev of ownEvents) {
    (eventsByDate[ev.date] ??= []).push(ev);
  }
  const sessionsByDate: Record<string, any[]> = {};
  for (const s of visibleSessions) {
    (sessionsByDate[s.date] ??= []).push(s);
  }

  return (
    <div className="flex" style={{ height: heightStyle ?? 'calc(100vh - 0px)' }}>
      {!perInvestor && (
        <div className="w-48 flex-shrink-0 border-r flex flex-col"
          style={{ borderColor: 'var(--ruled)', background: 'var(--paper)' }}>

          {/* Title + clear button */}
          <div className="flex items-center justify-between px-3 pt-4 pb-2">
            <p className="text-xs font-semibold tracking-wide uppercase"
              style={{ color: 'var(--navy)', opacity: 0.4, letterSpacing: '0.06em' }}>
              投資家
            </p>
            {selectedInvestorIds.size > 0 && (
              <button onClick={() => setSelectedInvestorIds(new Set())}
                className="flex items-center gap-0.5 text-xs px-1.5 py-0.5 rounded"
                style={{ color: 'var(--navy)', opacity: 0.45, background: 'rgba(34,48,77,0.07)' }}>
                <X size={10} />全員
              </button>
            )}
          </div>

          {/* Search input */}
          <div className="px-2 pb-2">
            <div className="relative">
              <Search size={11} className="absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                style={{ color: 'var(--navy)', opacity: 0.35 }} />
              <input type="text" value={invQuery} onChange={e => setInvQuery(e.target.value)}
                placeholder="名前で検索…"
                className="w-full pl-7 pr-3 py-1.5 text-xs rounded-lg border outline-none"
                style={{ background: 'var(--card)', borderColor: 'var(--ruled)', color: 'var(--navy)' }} />
              {invQuery && (
                <button onClick={() => setInvQuery('')} className="absolute right-2 top-1/2 -translate-y-1/2">
                  <X size={10} style={{ color: 'var(--navy)', opacity: 0.3 }} />
                </button>
              )}
            </div>
          </div>

          {/* Selection count */}
          {selectedInvestorIds.size > 0 && (
            <p className="text-xs px-3 pb-1.5" style={{ color: 'var(--navy)', opacity: 0.45 }}>
              {selectedInvestorIds.size}名を表示中
            </p>
          )}

          {/* Investor list */}
          <div className="flex-1 overflow-y-auto px-2 pb-3 space-y-0.5">
            {displayedInvestors.length === 0 ? (
              <p className="text-xs text-center py-4" style={{ color: 'var(--navy)', opacity: 0.35 }}>見つかりません</p>
            ) : displayedInvestors.map(inv => {
              const isSelected = selectedInvestorIds.has(inv.id);
              const hasFilter = selectedInvestorIds.size > 0;
              const active = !hasFilter || isSelected;
              return (
                <button key={inv.id} onClick={() => toggleInvestor(inv.id)}
                  className="w-full flex items-center gap-2.5 px-2 py-1.5 rounded-lg text-left transition-all"
                  style={{ background: isSelected ? `${inv.color ?? '#22304d'}14` : 'transparent' }}>
                  <span className="w-3 h-3 rounded-full flex-shrink-0 border-2 transition-all"
                    style={{
                      background: active ? (inv.color ?? '#22304d') : 'transparent',
                      borderColor: inv.color ?? '#22304d',
                      opacity: active ? 1 : 0.4,
                    }} />
                  <span className="text-sm leading-tight truncate"
                    style={{
                      color: 'var(--navy)',
                      fontWeight: isSelected ? 600 : 400,
                      opacity: active ? 1 : 0.4,
                    }}>
                    {inv.name}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      <div className={`${perInvestor ? 'p-4 md:p-6' : 'flex-1 min-w-0 p-4 md:p-6 overflow-hidden'} flex flex-col`}>
        {/* Toolbar */}
        <div className="flex items-center justify-between mb-3 flex-wrap gap-2">
          <div>
            <h1 className="font-heading text-2xl" style={{ color: 'var(--navy)' }}>
              {perInvestor ? `${investorName ?? ''} のカレンダー` : '代表カレンダー'}
            </h1>
            <p className="text-sm mt-0.5 font-mono-jp" style={{ color: 'var(--navy)', opacity: 0.6 }}>
              {view === 'week'
                ? `${format(weekStart, 'yyyy年M月d日')}〜${format(addDays(weekStart, 6), 'M月d日')}`
                : format(anchor, 'yyyy年M月')}
            </p>
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            {/* Nav */}
            <div className="flex items-center gap-1">
              <button onClick={() => view === 'week' ? setAnchor(subWeeks(anchor, 1)) : setAnchor(subMonths(anchor, 1))}
                className="p-2 rounded-lg border hover:bg-gray-100" style={{ borderColor: 'var(--ruled)' }}>
                <ChevronLeft size={16} style={{ color: 'var(--navy)' }} />
              </button>
              <button onClick={() => setAnchor(new Date())}
                className="px-3 py-1.5 text-sm rounded-lg border hover:bg-gray-100"
                style={{ borderColor: 'var(--ruled)', color: 'var(--navy)' }}>
                今日
              </button>
              <button onClick={() => view === 'week' ? setAnchor(addWeeks(anchor, 1)) : setAnchor(addMonths(anchor, 1))}
                className="p-2 rounded-lg border hover:bg-gray-100" style={{ borderColor: 'var(--ruled)' }}>
                <ChevronRight size={16} style={{ color: 'var(--navy)' }} />
              </button>
            </div>
            {/* View toggle */}
            <div className="flex rounded-lg border overflow-hidden" style={{ borderColor: 'var(--ruled)' }}>
              <button onClick={() => setView('week')}
                className="px-3 py-1.5 text-sm flex items-center gap-1"
                style={{ background: view === 'week' ? 'var(--navy)' : 'transparent', color: view === 'week' ? 'white' : 'var(--navy)' }}>
                <Columns3 size={14} />週
              </button>
              <button onClick={() => setView('month')}
                className="px-3 py-1.5 text-sm flex items-center gap-1 border-l"
                style={{ borderColor: 'var(--ruled)', background: view === 'month' ? 'var(--navy)' : 'transparent', color: view === 'month' ? 'white' : 'var(--navy)' }}>
                <LayoutGrid size={14} />月
              </button>
            </div>
            {!perInvestor && (
              <button onClick={() => openAdd()}
                className="flex items-center gap-1 px-3 py-1.5 text-sm rounded-lg text-white"
                style={{ background: 'var(--navy)' }}>
                <Plus size={14} />予定追加
              </button>
            )}
          </div>
        </div>

        {view === 'week' ? (
          <WeekGrid
            weekDays={weekDays}
            today={today}
            eventsByDate={eventsByDate}
            sessionsByDate={sessionsByDate}
            onEventClick={openEdit}
            onDayClick={openAdd}
          />
        ) : (
          <MonthGrid
            anchor={anchor}
            today={today}
            eventsByDate={eventsByDate}
            sessionsByDate={sessionsByDate}
            onEventClick={openEdit}
            onDayClick={(date) => { openAdd(date); }}
            onDayNavigate={(date) => { setAnchor(new Date(date)); setView('week'); }}
          />
        )}

        {/* Modal */}
        {modalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40"
            onClick={() => setModalOpen(false)}>
            <div className="rounded-2xl border p-6 w-full max-w-sm shadow-xl"
              style={{ background: 'var(--card)', borderColor: 'var(--ruled)' }}
              onClick={e => e.stopPropagation()}>
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-heading text-lg" style={{ color: 'var(--navy)' }}>
                  {editingEvent ? '予定を編集' : '予定を追加'}
                </h3>
                <button onClick={() => setModalOpen(false)}>
                  <X size={18} style={{ color: 'var(--navy)' }} />
                </button>
              </div>
              <form onSubmit={saveEvent} className="space-y-3">
                <div>
                  <label className="text-xs font-medium block mb-1" style={{ color: 'var(--navy)', opacity: 0.6 }}>タイトル</label>
                  <input
                    autoFocus
                    type="text"
                    value={form.label}
                    onChange={e => setForm(f => ({ ...f, label: e.target.value }))}
                    placeholder="打ち合わせ、外出など"
                    className="w-full rounded-lg px-3 py-2 text-sm border"
                    style={{ background: 'var(--paper)', borderColor: 'var(--ruled)', color: 'var(--navy)' }}
                    required
                  />
                </div>
                <div>
                  <label className="text-xs font-medium block mb-1" style={{ color: 'var(--navy)', opacity: 0.6 }}>日付</label>
                  <input
                    type="date"
                    value={form.date}
                    onChange={e => setForm(f => ({ ...f, date: e.target.value }))}
                    className="w-full rounded-lg px-3 py-2 text-sm border font-mono-jp"
                    style={{ background: 'var(--paper)', borderColor: 'var(--ruled)', color: 'var(--navy)' }}
                    required
                  />
                </div>
                <label className="flex items-center gap-2 text-sm cursor-pointer" style={{ color: 'var(--navy)' }}>
                  <input
                    type="checkbox"
                    checked={form.is_all_day}
                    onChange={e => setForm(f => ({ ...f, is_all_day: e.target.checked }))}
                    className="rounded"
                  />
                  終日
                </label>
                {!form.is_all_day && (
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="text-xs font-medium block mb-1" style={{ color: 'var(--navy)', opacity: 0.6 }}>開始</label>
                      <input
                        type="time"
                        value={form.start_time}
                        onChange={e => setForm(f => ({ ...f, start_time: e.target.value }))}
                        className="w-full rounded-lg px-3 py-2 text-sm border font-mono-jp"
                        style={{ background: 'var(--paper)', borderColor: 'var(--ruled)', color: 'var(--navy)' }}
                        required
                      />
                    </div>
                    <div>
                      <label className="text-xs font-medium block mb-1" style={{ color: 'var(--navy)', opacity: 0.6 }}>終了</label>
                      <input
                        type="time"
                        value={form.end_time}
                        onChange={e => setForm(f => ({ ...f, end_time: e.target.value }))}
                        className="w-full rounded-lg px-3 py-2 text-sm border font-mono-jp"
                        style={{ background: 'var(--paper)', borderColor: 'var(--ruled)', color: 'var(--navy)' }}
                        required
                      />
                    </div>
                  </div>
                )}
                <div className="flex gap-2 pt-2">
                  {editingEvent && (
                    <button type="button" onClick={deleteEvent}
                      className="px-4 py-2 rounded-lg text-sm border text-red-600 border-red-200 hover:bg-red-50">
                      削除
                    </button>
                  )}
                  <button type="submit" disabled={saving}
                    className="flex-1 rounded-lg py-2 text-sm font-medium text-white disabled:opacity-50"
                    style={{ background: 'var(--navy)' }}>
                    {saving ? '保存中…' : (editingEvent ? '更新する' : '追加する')}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

// ── Week View ────────────────────────────────────────────────────────────────

function WeekGrid({ weekDays, today, eventsByDate, sessionsByDate, onEventClick, onDayClick }: {
  weekDays: Date[];
  today: string;
  eventsByDate: Record<string, OwnEvent[]>;
  sessionsByDate: Record<string, any[]>;
  onEventClick: (ev: OwnEvent) => void;
  onDayClick: (date: string) => void;
}) {
  const DAY_LABELS = ['月', '火', '水', '木', '金', '土', '日'];

  return (
    <div className="rounded-xl border overflow-hidden flex flex-col flex-1" style={{ borderColor: 'var(--ruled)' }}>
      {/* Day headers */}
      <div className="grid border-b flex-shrink-0"
        style={{ gridTemplateColumns: '52px repeat(7, 1fr)', borderColor: 'var(--ruled)' }}>
        <div className="border-r" style={{ borderColor: 'var(--ruled)', background: 'var(--paper)' }} />
        {weekDays.map((day, i) => {
          const dayStr = format(day, 'yyyy-MM-dd');
          const isToday = dayStr === today;
          const allDayEvents = (eventsByDate[dayStr] ?? []).filter(e => e.is_all_day);
          return (
            <div key={i}
              className="border-r last:border-0 text-center"
              style={{ borderColor: 'var(--ruled)', background: isToday ? 'rgba(45,91,138,0.06)' : 'var(--paper)' }}>
              <div className="p-1">
                <div className="text-xs opacity-50 font-mono-jp" style={{ color: 'var(--navy)' }}>{format(day, 'M/d')}</div>
                <div className={`text-sm ${isToday ? 'font-bold' : ''}`}
                  style={{ color: i === 6 ? '#2d5b8a' : i === 5 ? '#c2342e' : 'var(--navy)' }}>
                  {DAY_LABELS[i]}
                </div>
              </div>
              {/* All-day event strip */}
              {allDayEvents.length > 0 && (
                <div className="px-0.5 pb-1 space-y-0.5">
                  {allDayEvents.map(ev => (
                    <button key={ev.id} onClick={() => onEventClick(ev)}
                      className="w-full text-left px-1 rounded text-white truncate hatch-bg"
                      style={{ fontSize: 10, color: 'var(--navy)' }}>
                      {ev.label}
                    </button>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Time grid */}
      <div className="overflow-auto flex-1">
        <div className="grid relative" style={{ gridTemplateColumns: '52px repeat(7, 1fr)', height: TOTAL_HEIGHT }}>
          {/* Hour lines */}
          {HOURS.map(h => (
            <div key={h} className="absolute left-0 right-0 border-t pointer-events-none"
              style={{
                borderColor: 'var(--ruled)',
                top: (h - START_HOUR) * HOUR_HEIGHT,
                width: '100%',
                zIndex: 0,
              }}>
              <span className="absolute left-0 top-0 font-mono-jp text-xs pl-1 pr-2 leading-none -translate-y-1/2 bg-white"
                style={{ color: 'var(--navy)', opacity: 0.45, background: 'var(--paper)', paddingLeft: 4, fontSize: 10 }}>
                {h}:00
              </span>
            </div>
          ))}

          {/* Time column */}
          <div className="border-r" style={{ borderColor: 'var(--ruled)', background: 'var(--paper)', gridRow: 1, gridColumn: 1, zIndex: 1 }} />

          {/* Day columns */}
          {weekDays.map((day, di) => {
            const dayStr = format(day, 'yyyy-MM-dd');
            const isToday = dayStr === today;
            const dayEvents = (eventsByDate[dayStr] ?? []).filter(e => !e.is_all_day);
            const daySessions = sessionsByDate[dayStr] ?? [];

            return (
              <div key={di}
                className="relative border-r last:border-0"
                style={{
                  borderColor: 'var(--ruled)',
                  background: isToday ? 'rgba(45,91,138,0.02)' : 'transparent',
                  gridColumn: di + 2,
                  gridRow: 1,
                }}>
                {/* Click to add */}
                <div className="absolute inset-0" onClick={() => onDayClick(dayStr)} style={{ zIndex: 0 }} />

                {/* Own events */}
                {dayEvents.map(ev => ev.start_time && ev.end_time ? (
                  <button key={ev.id}
                    onClick={e => { e.stopPropagation(); onEventClick(ev); }}
                    className="absolute left-0.5 right-0.5 rounded hatch-bg text-left px-1 overflow-hidden hover:opacity-80"
                    style={{
                      top: timeToTop(ev.start_time) + 1,
                      height: Math.max(timeToPx(ev.start_time, ev.end_time) - 2, 18),
                      fontSize: 10,
                      zIndex: 2,
                      color: 'var(--navy)',
                    }}>
                    <span className="font-medium truncate block">{ev.label}</span>
                  </button>
                ) : null)}

                {/* Sessions */}
                {daySessions.map((sess: any) => {
                  const color = sess.investors?.color ?? '#2d5b8a';
                  const filled = (sess.slots ?? []).filter((sl: any) => sl.venture_id).length;
                  return (
                    <a key={sess.id} href={`/sessions/${sess.id}`}
                      onClick={e => e.stopPropagation()}
                      className="absolute left-0.5 right-0.5 rounded text-white overflow-hidden hover:opacity-80 transition-opacity"
                      style={{
                        top: timeToTop(sess.start_time) + 1,
                        height: Math.max(timeToPx(sess.start_time, sess.end_time) - 2, 18),
                        background: color,
                        fontSize: 10,
                        padding: '1px 4px',
                        zIndex: 3,
                      }}>
                      <span className="font-medium truncate block">{sess.investors?.name}</span>
                      <span className="opacity-80">{filled}/{sess.slots?.length}枠</span>
                    </a>
                  );
                })}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

// ── Month View ───────────────────────────────────────────────────────────────

function MonthGrid({ anchor, today, eventsByDate, sessionsByDate, onEventClick, onDayClick, onDayNavigate }: {
  anchor: Date;
  today: string;
  eventsByDate: Record<string, OwnEvent[]>;
  sessionsByDate: Record<string, any[]>;
  onEventClick: (ev: OwnEvent) => void;
  onDayClick: (date: string) => void;
  onDayNavigate: (date: string) => void;
}) {
  const monthStart = startOfMonth(anchor);
  const monthEnd = endOfMonth(anchor);
  const gridStart = startOfWeek(monthStart, { weekStartsOn: 1 });

  const weeks: Date[][] = [];
  let cur = gridStart;
  while (cur <= monthEnd || weeks.length < 4) {
    weeks.push(Array.from({ length: 7 }, (_, i) => addDays(cur, i)));
    cur = addDays(cur, 7);
    if (cur > monthEnd && weeks.length >= 5) break;
  }

  const DAY_LABELS = ['月', '火', '水', '木', '金', '土', '日'];

  return (
    <div className="rounded-xl border overflow-hidden flex-1" style={{ borderColor: 'var(--ruled)' }}>
      {/* Day labels */}
      <div className="grid border-b" style={{ gridTemplateColumns: 'repeat(7, 1fr)', borderColor: 'var(--ruled)' }}>
        {DAY_LABELS.map((d, i) => (
          <div key={d} className="p-2 text-center text-xs font-medium border-r last:border-0"
            style={{
              borderColor: 'var(--ruled)',
              background: 'var(--paper)',
              color: i === 5 ? '#c2342e' : i === 6 ? '#2d5b8a' : 'var(--navy)',
            }}>
            {d}
          </div>
        ))}
      </div>
      {/* Week rows */}
      {weeks.map((week, wi) => (
        <div key={wi} className="grid border-b last:border-0" style={{ gridTemplateColumns: 'repeat(7, 1fr)', borderColor: 'var(--ruled)', minHeight: 100 }}>
          {week.map((day, di) => {
            const dayStr = format(day, 'yyyy-MM-dd');
            const isToday = dayStr === today;
            const inMonth = day >= startOfMonth(anchor) && day <= endOfMonth(anchor);
            const dayEvents = eventsByDate[dayStr] ?? [];
            const daySessions = sessionsByDate[dayStr] ?? [];

            return (
              <div key={di}
                className="border-r last:border-0 p-1"
                style={{
                  borderColor: 'var(--ruled)',
                  background: isToday ? 'rgba(45,91,138,0.04)' : 'transparent',
                  opacity: inMonth ? 1 : 0.35,
                }}>
                <div className="flex items-center justify-between mb-0.5">
                  <button
                    onClick={() => onDayNavigate(dayStr)}
                    className={`text-xs font-mono-jp w-6 h-6 rounded-full flex items-center justify-center ${isToday ? 'text-white font-bold' : ''}`}
                    style={{ background: isToday ? 'var(--navy)' : 'transparent', color: isToday ? 'white' : 'var(--navy)' }}>
                    {format(day, 'd')}
                  </button>
                  <button onClick={() => onDayClick(dayStr)} className="opacity-30 hover:opacity-70">
                    <Plus size={12} style={{ color: 'var(--navy)' }} />
                  </button>
                </div>
                <div className="space-y-0.5">
                  {dayEvents.map(ev => (
                    <button key={ev.id} onClick={() => onEventClick(ev)}
                      className="w-full text-left truncate rounded px-1 hatch-bg hover:opacity-80"
                      style={{ fontSize: 10, color: 'var(--navy)' }}>
                      {ev.is_all_day ? '' : ev.start_time?.slice(0, 5) + ' '}{ev.label}
                    </button>
                  ))}
                  {daySessions.map((sess: any) => (
                    <a key={sess.id} href={`/sessions/${sess.id}`}
                      className="w-full block text-left truncate rounded px-1 text-white hover:opacity-80"
                      style={{ fontSize: 10, background: sess.investors?.color ?? '#2d5b8a' }}>
                      {sess.start_time?.slice(0, 5)} {sess.investors?.name}
                    </a>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      ))}
    </div>
  );
}
