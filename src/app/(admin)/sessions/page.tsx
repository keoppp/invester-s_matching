import { createClient } from '@/lib/supabase/server';
import Link from 'next/link';
import { formatDate, formatTime } from '@/lib/utils';
import { Plus, Users, MapPin, Video } from 'lucide-react';
import type { Session } from '@/lib/types';

export default async function SessionsPage() {
  const supabase = await createClient();
  const today = new Date().toISOString().slice(0, 10);

  const { data: sessions } = await supabase
    .from('sessions')
    .select(`
      *,
      investors(id, name, color, org),
      slots(id, status, venture_id)
    `)
    .gte('date', today)
    .order('date')
    .order('start_time');

  const { data: pastSessions } = await supabase
    .from('sessions')
    .select(`*, investors(id, name, color, org), slots(id, status, venture_id)`)
    .lt('date', today)
    .order('date', { ascending: false })
    .limit(20);

  return (
    <div className="p-4 md:p-6 max-w-4xl">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="font-heading text-2xl" style={{ color: 'var(--navy)' }}>商談会</h1>
          <p className="text-sm mt-1" style={{ color: 'var(--navy)', opacity: 0.6 }}>投資家×開催日×枠の管理</p>
        </div>
        <Link href="/sessions/new"
          className="flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium text-white"
          style={{ background: 'var(--navy)' }}>
          <Plus size={16} />
          <span className="hidden sm:inline">商談会を作成</span>
        </Link>
      </div>

      <section className="mb-8">
        <h2 className="text-xs font-medium uppercase tracking-wider mb-3" style={{ color: 'var(--navy)', opacity: 0.5 }}>
          今後の商談会
        </h2>
        {sessions?.length ? (
          <div className="space-y-3">
            {sessions.map((s: any) => <SessionCard key={s.id} session={s} />)}
          </div>
        ) : (
          <EmptyState />
        )}
      </section>

      {pastSessions?.length ? (
        <section>
          <h2 className="text-xs font-medium uppercase tracking-wider mb-3" style={{ color: 'var(--navy)', opacity: 0.5 }}>
            過去の商談会
          </h2>
          <div className="space-y-3">
            {pastSessions.map((s: any) => <SessionCard key={s.id} session={s} past />)}
          </div>
        </section>
      ) : null}
    </div>
  );
}

function SessionCard({ session, past = false }: { session: any; past?: boolean }) {
  const slots = session.slots ?? [];
  const filled = slots.filter((s: any) => s.venture_id).length;
  const total = slots.length;

  return (
    <Link href={`/sessions/${session.id}`}
      className="block rounded-xl border p-4 hover:shadow-md transition-shadow"
      style={{ background: 'var(--card)', borderColor: 'var(--ruled)', opacity: past ? 0.7 : 1 }}>
      <div className="flex items-start gap-3">
        <div className="w-3 h-3 rounded-full mt-1 flex-shrink-0" style={{ background: session.investors?.color ?? '#2d5b8a' }} />
        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div>
              <p className="font-medium text-sm" style={{ color: 'var(--navy)' }}>
                {session.investors?.name}
                {session.investors?.org && <span className="font-normal text-xs ml-2 opacity-60">{session.investors.org}</span>}
              </p>
              <p className="font-mono-jp text-sm mt-0.5" style={{ color: 'var(--navy)', opacity: 0.8 }}>
                {formatDate(session.date, 'yyyy年M月d日(EEE)')} &nbsp;
                {formatTime(session.start_time)}–{formatTime(session.end_time)}
              </p>
            </div>
            <div className="text-right flex-shrink-0">
              <div className="font-mono-jp text-lg font-bold" style={{ color: filled === total ? '#2e7d5b' : 'var(--navy)' }}>
                {filled}<span className="text-sm font-normal opacity-60">/{total}</span>
              </div>
              <p className="text-xs" style={{ color: 'var(--navy)', opacity: 0.5 }}>枠埋まり</p>
            </div>
          </div>
          <div className="flex items-center gap-3 mt-2 text-xs" style={{ color: 'var(--navy)', opacity: 0.6 }}>
            {session.is_online ? (
              <span className="flex items-center gap-1"><Video size={12} />オンライン</span>
            ) : session.venue ? (
              <span className="flex items-center gap-1"><MapPin size={12} />{session.venue}</span>
            ) : null}
            <span>{session.slot_minutes}分枠</span>
          </div>
          {/* Slot status mini-bar */}
          <div className="flex gap-1 mt-3 flex-wrap">
            {slots.map((slot: any) => (
              <div key={slot.id} className="w-6 h-2 rounded-sm"
                style={{
                  background:
                    slot.status === '空き' ? '#e5e7eb' :
                    slot.status === '仮予約' ? '#2d5b8a' :
                    slot.status === '確定' ? '#c2342e' :
                    slot.status === '照合済み' ? '#2e7d5b' :
                    '#9ca3af'
                }} />
            ))}
          </div>
        </div>
      </div>
    </Link>
  );
}

function EmptyState() {
  return (
    <div className="rounded-xl border p-8 text-center" style={{ background: 'var(--card)', borderColor: 'var(--ruled)' }}>
      <Users size={32} className="mx-auto mb-3" style={{ color: 'var(--navy)', opacity: 0.3 }} />
      <p className="text-sm" style={{ color: 'var(--navy)', opacity: 0.6 }}>今後の商談会はありません</p>
      <Link href="/sessions/new" className="inline-flex items-center gap-1 mt-3 text-sm hover:underline" style={{ color: '#2d5b8a' }}>
        <Plus size={14} />新しい商談会を作成する
      </Link>
    </div>
  );
}
