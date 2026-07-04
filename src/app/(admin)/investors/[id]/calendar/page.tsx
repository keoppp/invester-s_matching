import { createClient } from '@/lib/supabase/server';
import { notFound } from 'next/navigation';
import Link from 'next/link';
import { ArrowLeft, Plus, CalendarDays, List } from 'lucide-react';
import { formatDate, formatTime } from '@/lib/utils';
import { SlotBadge } from '@/components/ui/Badge';
import CalendarApp from '@/components/admin/CalendarApp';

interface PageProps {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ view?: string }>;
}

export default async function InvestorCalendarPage({ params, searchParams }: PageProps) {
  const { id } = await params;
  const { view = 'list' } = await searchParams;
  const supabase = await createClient();

  const { data: inv } = await supabase
    .from('investors')
    .select('id, name, org, color')
    .eq('id', id)
    .single();

  if (!inv) notFound();

  // Sessions only needed for list view
  const sessions = view === 'list'
    ? (await supabase
        .from('sessions')
        .select('*, slots(id, start_time, end_time, status, venture_id, ventures(name, contact_name))')
        .eq('investor_id', id)
        .order('date', { ascending: false })
        .order('start_time')
      ).data
    : null;

  // Shared page header (56px = h-14)
  const header = (
    <div className="h-14 flex items-center gap-2 px-4 border-b flex-shrink-0"
      style={{ borderColor: 'var(--ruled)', background: 'var(--paper)' }}>
      <Link href={`/investors/${id}`} className="p-1.5 rounded-lg hover:bg-gray-100 flex-shrink-0">
        <ArrowLeft size={15} style={{ color: 'var(--navy)' }} />
      </Link>

      <div className="w-5 h-5 rounded-full flex-shrink-0" style={{ background: inv.color ?? '#22304d' }} />
      <div className="flex-1 min-w-0">
        <p className="font-medium text-sm truncate" style={{ color: 'var(--navy)' }}>{inv.name}</p>
        {inv.org && <p className="text-xs opacity-50 truncate" style={{ color: 'var(--navy)' }}>{inv.org}</p>}
      </div>

      {/* View toggle */}
      <div className="flex rounded-lg border overflow-hidden flex-shrink-0"
        style={{ borderColor: 'var(--ruled)' }}>
        <Link href={`/investors/${id}/calendar?view=list`}
          className="flex items-center gap-1.5 px-3 py-1.5 text-xs"
          style={{
            background: view === 'list' ? 'var(--navy)' : 'transparent',
            color: view === 'list' ? 'white' : 'var(--navy)',
          }}>
          <List size={12} />リスト
        </Link>
        <Link href={`/investors/${id}/calendar?view=calendar`}
          className="flex items-center gap-1.5 px-3 py-1.5 text-xs border-l"
          style={{
            borderColor: 'var(--ruled)',
            background: view === 'calendar' ? 'var(--navy)' : 'transparent',
            color: view === 'calendar' ? 'white' : 'var(--navy)',
          }}>
          <CalendarDays size={12} />カレンダー
        </Link>
      </div>

      <Link href={`/sessions/new?investor_id=${id}`}
        className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs text-white flex-shrink-0"
        style={{ background: inv.color ?? '#22304d' }}>
        <Plus size={12} />新規商談会
      </Link>
    </div>
  );

  // ── Calendar view ──────────────────────────────────────────────────────────
  if (view === 'calendar') {
    return (
      <div className="flex flex-col" style={{ height: '100vh' }}>
        {header}
        <div className="flex-1 overflow-hidden">
          <CalendarApp
            investorId={inv.id}
            investorName={inv.name}
            investorColor={inv.color ?? undefined}
            heightStyle="100%"
          />
        </div>
      </div>
    );
  }

  // ── List view ──────────────────────────────────────────────────────────────
  return (
    <>
      {header}
      <div className="p-4 md:p-6 max-w-3xl">
        {!sessions || sessions.length === 0 ? (
          <div className="rounded-xl border p-10 text-center"
            style={{ background: 'var(--card)', borderColor: 'var(--ruled)' }}>
            <CalendarDays size={32} className="mx-auto mb-3" style={{ color: 'var(--navy)', opacity: 0.2 }} />
            <p className="text-sm" style={{ color: 'var(--navy)', opacity: 0.5 }}>商談会がまだありません</p>
            <Link href={`/sessions/new?investor_id=${id}`}
              className="inline-flex items-center gap-2 mt-4 px-4 py-2 rounded-lg text-sm text-white"
              style={{ background: inv.color ?? '#22304d' }}>
              <Plus size={14} />最初の商談会を追加
            </Link>
          </div>
        ) : (
          <div className="space-y-4">
            {sessions.map((session: any) => {
              const slots = (session.slots ?? []).sort((a: any, b: any) =>
                a.start_time.localeCompare(b.start_time)
              );
              const filled = slots.filter((s: any) => s.venture_id).length;
              const confirmed = slots.filter((s: any) =>
                s.status === '確定' || s.status === '照合済み'
              ).length;

              return (
                <div key={session.id} className="rounded-xl border overflow-hidden"
                  style={{ background: 'var(--card)', borderColor: 'var(--ruled)' }}>
                  <div className="p-4 border-b" style={{ borderColor: 'var(--ruled)' }}>
                    <div className="flex items-start justify-between gap-3 flex-wrap">
                      <div>
                        <p className="font-medium font-mono-jp" style={{ color: 'var(--navy)' }}>
                          {formatDate(session.date, 'yyyy年M月d日(EEE)')}
                        </p>
                        <p className="text-sm mt-0.5 font-mono-jp" style={{ color: 'var(--navy)', opacity: 0.6 }}>
                          {formatTime(session.start_time)}–{formatTime(session.end_time)}
                          <span className="ml-3">{session.slot_minutes}分枠</span>
                          {session.venue && <span className="ml-3">{session.venue}</span>}
                          {session.is_online && <span className="ml-3">オンライン</span>}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-mono-jp" style={{ color: 'var(--navy)', opacity: 0.6 }}>
                          {filled}/{slots.length}枠 ({confirmed}確定)
                        </span>
                        <Link href={`/sessions/${session.id}`}
                          className="text-xs px-3 py-1.5 rounded-lg border hover:bg-gray-50"
                          style={{ borderColor: 'var(--ruled)', color: 'var(--navy)' }}>
                          詳細・編集
                        </Link>
                      </div>
                    </div>
                  </div>

                  {slots.length > 0 && (
                    <div className="divide-y" style={{ borderColor: 'var(--ruled)' }}>
                      {slots.map((slot: any) => (
                        <div key={slot.id} className="flex items-center gap-3 px-4 py-2.5">
                          <span className="font-mono-jp text-sm flex-shrink-0"
                            style={{ color: 'var(--navy)', minWidth: 90, opacity: 0.8 }}>
                            {formatTime(slot.start_time)}–{formatTime(slot.end_time)}
                          </span>
                          <SlotBadge status={slot.status} />
                          <div className="flex-1 min-w-0">
                            {slot.venture_id ? (
                              <>
                                <span className="text-sm font-medium truncate" style={{ color: 'var(--navy)' }}>
                                  {slot.ventures?.name ?? '—'}
                                </span>
                                <span className="text-xs ml-2" style={{ color: 'var(--navy)', opacity: 0.5 }}>
                                  {slot.ventures?.contact_name}
                                </span>
                              </>
                            ) : (
                              <span className="text-sm" style={{ color: 'var(--navy)', opacity: 0.35 }}>未割当</span>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </>
  );
}
