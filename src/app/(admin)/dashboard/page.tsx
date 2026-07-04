import { createClient } from '@/lib/supabase/server';
import { formatDate } from '@/lib/utils';
import Link from 'next/link';
import { Inbox, CalendarDays, AlertTriangle, CheckCircle, Clock, ArrowRight } from 'lucide-react';

export default async function DashboardPage() {
  const supabase = await createClient();
  const today = new Date().toISOString().slice(0, 10);

  const [
    { count: pendingVentures },
    { count: todaySessions },
    { count: unverified },
    { count: unreplied },
    { data: recentVentures },
    { data: upcomingSessions },
  ] = await Promise.all([
    supabase.from('ventures').select('*', { count: 'exact', head: true }).eq('status', '未対応'),
    supabase.from('sessions').select('*', { count: 'exact', head: true }).gte('date', today),
    supabase.from('slots').select('*', { count: 'exact', head: true }).eq('status', '確定'),
    supabase.from('slots').select('*', { count: 'exact', head: true }).eq('reminder_status', '未返信'),
    supabase.from('ventures').select('id, name, contact_name, status, created_at').order('created_at', { ascending: false }).limit(5),
    supabase.from('sessions')
      .select('id, date, start_time, investor_id, investors(name, color)')
      .gte('date', today)
      .order('date')
      .limit(5),
  ]);

  const stats = [
    { label: '未対応の申込', value: pendingVentures ?? 0, icon: Inbox, color: '#b07d22', href: '/inbox' },
    { label: '今後の商談会', value: todaySessions ?? 0, icon: CalendarDays, color: '#2d5b8a', href: '/sessions' },
    { label: '照合待ち', value: unverified ?? 0, icon: Clock, color: '#c2342e', href: '/verification' },
    { label: '未返信リマインド', value: unreplied ?? 0, icon: AlertTriangle, color: '#b07d22', href: '/verification?filter=unreplied' },
  ];

  return (
    <div className="md:ml-0 p-4 md:p-6 max-w-5xl">
      <div className="mb-6">
        <h1 className="font-heading text-2xl" style={{ color: 'var(--navy)' }}>ダッシュボード</h1>
        <p className="text-sm mt-1" style={{ color: 'var(--navy)', opacity: 0.6 }}>
          {formatDate(new Date())}
        </p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
        {stats.map(s => (
          <Link key={s.label} href={s.href}
            className="rounded-xl p-4 border flex flex-col gap-2 hover:shadow-md transition-shadow"
            style={{ background: 'var(--card)', borderColor: 'var(--ruled)' }}>
            <div className="flex items-center gap-2">
              <s.icon size={16} style={{ color: s.color }} />
              <span className="text-xs" style={{ color: 'var(--navy)', opacity: 0.7 }}>{s.label}</span>
            </div>
            <span className="font-mono-jp text-2xl font-bold" style={{ color: s.color }}>
              {s.value}
            </span>
          </Link>
        ))}
      </div>

      <div className="grid md:grid-cols-2 gap-4">
        {/* Recent applications */}
        <div className="rounded-xl border p-4" style={{ background: 'var(--card)', borderColor: 'var(--ruled)' }}>
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-sm font-medium" style={{ color: 'var(--navy)' }}>最新の申込</h2>
            <Link href="/inbox" className="text-xs flex items-center gap-1 hover:underline" style={{ color: '#2d5b8a' }}>
              すべて見る <ArrowRight size={12} />
            </Link>
          </div>
          {recentVentures?.length ? (
            <div className="space-y-2">
              {recentVentures.map((v: any) => (
                <Link key={v.id} href={`/ventures/${v.id}`}
                  className="flex items-center justify-between py-2 border-b last:border-0 hover:bg-gray-50 -mx-2 px-2 rounded"
                  style={{ borderColor: 'var(--ruled)' }}>
                  <div>
                    <p className="text-sm font-medium" style={{ color: 'var(--navy)' }}>{v.name}</p>
                    <p className="text-xs" style={{ color: 'var(--navy)', opacity: 0.6 }}>{v.contact_name}</p>
                  </div>
                  <span className={`text-xs px-2 py-0.5 rounded ${
                    v.status === '未対応' ? 'bg-gray-100 text-gray-600' :
                    v.status === '提案待ち' ? 'bg-amber-100 text-amber-800' :
                    v.status === 'マッチング済み' ? 'bg-green-100 text-green-800' :
                    'bg-gray-100 text-gray-500'
                  }`}>{v.status}</span>
                </Link>
              ))}
            </div>
          ) : (
            <p className="text-sm text-center py-4" style={{ color: 'var(--navy)', opacity: 0.5 }}>
              申込はまだありません
            </p>
          )}
        </div>

        {/* Upcoming sessions */}
        <div className="rounded-xl border p-4" style={{ background: 'var(--card)', borderColor: 'var(--ruled)' }}>
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-sm font-medium" style={{ color: 'var(--navy)' }}>今後の商談会</h2>
            <Link href="/sessions" className="text-xs flex items-center gap-1 hover:underline" style={{ color: '#2d5b8a' }}>
              すべて見る <ArrowRight size={12} />
            </Link>
          </div>
          {upcomingSessions?.length ? (
            <div className="space-y-2">
              {upcomingSessions.map((s: any) => (
                <Link key={s.id} href={`/sessions/${s.id}`}
                  className="flex items-center gap-3 py-2 border-b last:border-0 hover:bg-gray-50 -mx-2 px-2 rounded"
                  style={{ borderColor: 'var(--ruled)' }}>
                  <div className="w-2 h-2 rounded-full flex-shrink-0"
                    style={{ background: s.investors?.color ?? '#2d5b8a' }} />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium truncate" style={{ color: 'var(--navy)' }}>
                      {s.investors?.name}
                    </p>
                    <p className="text-xs font-mono-jp" style={{ color: 'var(--navy)', opacity: 0.6 }}>
                      {formatDate(s.date, 'M月d日(EEE)')} {s.start_time?.slice(0, 5)}〜
                    </p>
                  </div>
                </Link>
              ))}
            </div>
          ) : (
            <p className="text-sm text-center py-4" style={{ color: 'var(--navy)', opacity: 0.5 }}>
              予定されている商談会はありません
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
