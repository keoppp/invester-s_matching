import { createClient } from '@/lib/supabase/server';
import { notFound } from 'next/navigation';
import { formatDate, formatTime } from '@/lib/utils';
import Link from 'next/link';
import { ArrowLeft, MapPin, Video, Calendar, User, Clock } from 'lucide-react';
import SlotManager from '@/components/admin/SlotManager';

export default async function SessionDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();

  const { data: session, error: sessionError } = await supabase
    .from('sessions')
    .select(`*, investors(*), slots(id, start_time, end_time, status, venture_id, contact_name, reminder_status, reminder_sent_at, replied_at, online_url, created_at)`)
    .eq('id', id)
    .single();

  if (sessionError) console.error('[sessions/[id]] session fetch error:', sessionError);
  if (!session) notFound();

  const ventureIds = [...new Set((session.slots ?? []).map((s: any) => s.venture_id).filter(Boolean))];
  const { data: ventures } = ventureIds.length > 0
    ? await supabase.from('ventures').select('id, name, contact_name, status').in('id', ventureIds)
    : { data: [] };
  const ventureMap = Object.fromEntries((ventures ?? []).map((v: any) => [v.id, v]));

  const slots = (session.slots ?? [])
    .map((s: any) => ({ ...s, ventures: s.venture_id ? (ventureMap[s.venture_id] ?? null) : null }))
    .sort((a: any, b: any) => a.start_time.localeCompare(b.start_time));

  const total    = slots.length;
  const assigned = slots.filter((s: any) => s.venture_id).length;
  const confirmed = slots.filter((s: any) => s.status === '確定' || s.status === '照合済み').length;

  const inv = session.investors;

  return (
    <div className="p-4 md:p-6 max-w-3xl">
      {/* Back */}
      <div className="flex items-center gap-2 mb-5">
        <Link href="/sessions" className="p-2 rounded-lg hover:bg-gray-100">
          <ArrowLeft size={16} style={{ color: 'var(--navy)' }} />
        </Link>
        <span className="text-sm font-medium" style={{ color: 'var(--navy)' }}>商談会詳細</span>
      </div>

      {/* ── 3-block header ── */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mb-6">
        {/* Block 1: Date */}
        <div className="rounded-xl border p-4 flex items-start gap-3"
          style={{ background: 'var(--card)', borderColor: 'var(--ruled)' }}>
          <Calendar size={18} style={{ color: 'var(--navy)', opacity: 0.5, flexShrink: 0 }} className="mt-0.5" />
          <div>
            <p className="text-xs opacity-50 mb-0.5" style={{ color: 'var(--navy)' }}>日程</p>
            <p className="font-heading text-lg leading-tight" style={{ color: 'var(--navy)' }}>
              {formatDate(session.date, 'M月d日(EEE)')}
            </p>
            <p className="font-mono-jp text-sm mt-0.5" style={{ color: 'var(--navy)', opacity: 0.7 }}>
              {formatTime(session.start_time)}–{formatTime(session.end_time)}
            </p>
          </div>
        </div>

        {/* Block 2: Investor */}
        <div className="rounded-xl border p-4 flex items-start gap-3"
          style={{ background: 'var(--card)', borderColor: 'var(--ruled)' }}>
          {inv ? (
            <>
              <div className="w-9 h-9 rounded-full flex items-center justify-center text-white font-medium flex-shrink-0"
                style={{ background: inv.color ?? '#22304d' }}>
                {inv.name.slice(0, 1)}
              </div>
              <div className="min-w-0">
                <p className="text-xs opacity-50 mb-0.5" style={{ color: 'var(--navy)' }}>投資家</p>
                <p className="font-medium truncate" style={{ color: 'var(--navy)' }}>{inv.name}</p>
                {inv.org && (
                  <p className="text-xs opacity-60 truncate" style={{ color: 'var(--navy)' }}>{inv.org}</p>
                )}
              </div>
            </>
          ) : (
            <>
              <User size={18} style={{ color: 'var(--navy)', opacity: 0.5 }} className="mt-0.5" />
              <span className="text-sm opacity-40" style={{ color: 'var(--navy)' }}>投資家未設定</span>
            </>
          )}
        </div>

        {/* Block 3: Format + slot summary */}
        <div className="rounded-xl border p-4 flex items-start gap-3"
          style={{ background: 'var(--card)', borderColor: 'var(--ruled)' }}>
          {session.is_online
            ? <Video size={18} style={{ color: '#2d5b8a', flexShrink: 0 }} className="mt-0.5" />
            : <MapPin size={18} style={{ color: 'var(--navy)', opacity: 0.5, flexShrink: 0 }} className="mt-0.5" />}
          <div>
            <p className="text-xs opacity-50 mb-0.5" style={{ color: 'var(--navy)' }}>形式</p>
            <p className="font-medium text-sm" style={{ color: 'var(--navy)' }}>
              {session.is_online ? 'オンライン' : (session.venue ?? '対面')}
            </p>
            <div className="flex items-center gap-1.5 mt-1">
              <Clock size={11} style={{ color: 'var(--navy)', opacity: 0.5 }} />
              <span className="text-xs opacity-60" style={{ color: 'var(--navy)' }}>
                {session.slot_minutes}分枠
              </span>
              <span className="text-xs font-mono-jp font-medium"
                style={{ color: confirmed > 0 ? '#2e7d5b' : 'var(--navy)', opacity: confirmed > 0 ? 1 : 0.6 }}>
                {confirmed}/{total}確定
              </span>
              {assigned > confirmed && (
                <span className="text-xs font-mono-jp" style={{ color: '#b07d22' }}>
                  ({assigned - confirmed}仮予約)
                </span>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Slot manager */}
      <SlotManager
        sessionId={session.id}
        initialSlots={slots}
        investorColor={inv?.color}
        investorId={session.investor_id}
        sessionDate={session.date}
      />
    </div>
  );
}
