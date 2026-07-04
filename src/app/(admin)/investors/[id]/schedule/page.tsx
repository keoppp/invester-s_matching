import { createClient } from '@/lib/supabase/server';
import { notFound } from 'next/navigation';
import Link from 'next/link';
import { ArrowLeft, Plus, CalendarDays } from 'lucide-react';
import { formatDate, formatTime } from '@/lib/utils';
import { SlotBadge } from '@/components/ui/Badge';

export default async function InvestorSchedulePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();

  const [{ data: investor }, { data: sessions }] = await Promise.all([
    supabase.from('investors').select('id, name, org, color').eq('id', id).single(),
    supabase
      .from('sessions')
      .select('*, slots(id, start_time, end_time, status, venture_id, ventures(name, contact_name))')
      .eq('investor_id', id)
      .order('date', { ascending: false })
      .order('start_time'),
  ]);

  if (!investor) notFound();

  return (
    <div className="p-4 md:p-6 max-w-3xl">
      {/* Header */}
      <div className="flex items-center gap-3 mb-6">
        <Link href={`/investors/${id}`} className="p-2 rounded-lg hover:bg-gray-100">
          <ArrowLeft size={16} style={{ color: 'var(--navy)' }} />
        </Link>
        <div className="flex items-center gap-2 flex-1 min-w-0">
          <div className="w-3 h-3 rounded-full flex-shrink-0" style={{ background: investor.color }} />
          <div className="min-w-0">
            <h1 className="font-heading text-2xl truncate" style={{ color: 'var(--navy)' }}>
              {investor.name}
            </h1>
            {investor.org && (
              <p className="text-sm opacity-60" style={{ color: 'var(--navy)' }}>{investor.org}</p>
            )}
          </div>
        </div>
        <Link
          href={`/sessions/new?investor_id=${id}`}
          className="flex items-center gap-2 px-4 py-2 rounded-lg text-sm text-white flex-shrink-0"
          style={{ background: investor.color }}>
          <Plus size={14} />
          新規商談会
        </Link>
      </div>

      {/* Sessions list */}
      {!sessions || sessions.length === 0 ? (
        <div className="rounded-xl border p-10 text-center" style={{ background: 'var(--card)', borderColor: 'var(--ruled)' }}>
          <CalendarDays size={32} className="mx-auto mb-3" style={{ color: 'var(--navy)', opacity: 0.2 }} />
          <p className="text-sm" style={{ color: 'var(--navy)', opacity: 0.5 }}>商談会がまだありません</p>
          <Link
            href={`/sessions/new?investor_id=${id}`}
            className="inline-flex items-center gap-2 mt-4 px-4 py-2 rounded-lg text-sm text-white"
            style={{ background: investor.color }}>
            <Plus size={14} />
            最初の商談会を追加
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {sessions.map((session: any) => {
            const slots = (session.slots ?? []).sort((a: any, b: any) => a.start_time.localeCompare(b.start_time));
            const filled = slots.filter((s: any) => s.venture_id).length;
            const confirmed = slots.filter((s: any) => s.status === '確定' || s.status === '照合済み').length;

            return (
              <div key={session.id} className="rounded-xl border overflow-hidden"
                style={{ background: 'var(--card)', borderColor: 'var(--ruled)' }}>
                {/* Session header */}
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

                {/* Slots */}
                {slots.length > 0 && (
                  <div className="divide-y" style={{ borderColor: 'var(--ruled)' }}>
                    {slots.map((slot: any) => (
                      <div key={slot.id} className="flex items-center gap-3 px-4 py-2.5">
                        <span className="font-mono-jp text-sm flex-shrink-0" style={{ color: 'var(--navy)', minWidth: 90, opacity: 0.8 }}>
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
  );
}
