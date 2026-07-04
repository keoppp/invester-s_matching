import { createClient } from '@/lib/supabase/server';
import { formatDate, formatTime } from '@/lib/utils';
import { SlotBadge, ReminderBadge } from '@/components/ui/Badge';
import VerificationActions from '@/components/admin/VerificationActions';
import { ClipboardCheck, AlertTriangle } from 'lucide-react';

interface PageProps {
  searchParams: Promise<{ filter?: string }>;
}

export default async function VerificationPage({ searchParams }: PageProps) {
  const supabase = await createClient();
  const sp = await searchParams;
  const filterUnreplied = sp.filter === 'unreplied';

  let query = supabase
    .from('slots')
    .select(`
      *, notified_at,
      ventures(id, name, contact_name, email, docs, pres_file_url, sheet_file_url, hp),
      sessions(id, date, start_time, end_time, is_online, zoom_url, investors(id, name, color))
    `)
    .not('venture_id', 'is', null)
    .not('status', 'eq', 'キャンセル')
    .order('sessions(date)', { ascending: true });

  if (filterUnreplied) {
    query = query.eq('reminder_status', '未返信');
  }

  const { data: slots } = await query;

  const unrepliedCount = slots?.filter(s => s.reminder_status === '未返信').length ?? 0;

  return (
    <div className="p-4 md:p-6 max-w-4xl">
      <div className="flex items-center justify-between mb-6 flex-wrap gap-2">
        <div>
          <h1 className="font-heading text-2xl" style={{ color: 'var(--navy)' }}>予約照合</h1>
          <p className="text-sm mt-1" style={{ color: 'var(--navy)', opacity: 0.6 }}>
            資料3点の確認とリマインド管理
          </p>
        </div>
        <div className="flex gap-2">
          <a href="/verification"
            className={`text-xs px-3 py-1.5 rounded-lg border ${!filterUnreplied ? 'font-medium' : ''}`}
            style={{
              borderColor: 'var(--ruled)',
              background: filterUnreplied ? 'transparent' : 'var(--navy)',
              color: filterUnreplied ? 'var(--navy)' : 'white',
            }}>
            すべて
          </a>
          <a href="/verification?filter=unreplied"
            className={`text-xs px-3 py-1.5 rounded-lg border flex items-center gap-1 ${filterUnreplied ? 'font-medium' : ''}`}
            style={{
              borderColor: unrepliedCount > 0 ? '#b07d22' : 'var(--ruled)',
              background: filterUnreplied ? '#b07d22' : 'transparent',
              color: filterUnreplied ? 'white' : unrepliedCount > 0 ? '#b07d22' : 'var(--navy)',
            }}>
            <AlertTriangle size={12} />
            未返信のみ {unrepliedCount > 0 && `(${unrepliedCount})`}
          </a>
        </div>
      </div>

      {slots?.length === 0 ? (
        <div className="rounded-xl border p-8 text-center" style={{ background: 'var(--card)', borderColor: 'var(--ruled)' }}>
          <ClipboardCheck size={28} className="mx-auto mb-2" style={{ color: 'var(--navy)', opacity: 0.3 }} />
          <p className="text-sm" style={{ color: 'var(--navy)', opacity: 0.5 }}>
            {filterUnreplied ? '未返信の予約はありません' : '予約がありません'}
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {slots?.map((slot: any) => {
            const v = slot.ventures;
            const docs = v?.docs ?? {};
            const hasHp = !!(v?.hp || docs?.hp);
            const hasPres = !!(v?.pres_file_url || docs?.pres);
            const hasSheet = !!(v?.sheet_file_url || docs?.sheet);
            const allDocs = hasHp && hasPres && hasSheet;

            return (
              <div key={slot.id} className="rounded-xl border overflow-hidden"
                style={{ background: 'var(--card)', borderColor: 'var(--ruled)' }}>
                <div className="p-4">
                  <div className="flex items-start gap-3 flex-wrap">
                    <div className="flex-1 min-w-0">
                      {/* Session info */}
                      <div className="flex items-center gap-2 mb-1 flex-wrap">
                        <div className="w-2 h-2 rounded-full flex-shrink-0"
                          style={{ background: slot.sessions?.investors?.color ?? '#2d5b8a' }} />
                        <span className="text-xs" style={{ color: 'var(--navy)', opacity: 0.6 }}>
                          {slot.sessions?.investors?.name}
                        </span>
                        <span className="font-mono-jp text-xs" style={{ color: 'var(--navy)', opacity: 0.6 }}>
                          {slot.sessions?.date ? formatDate(slot.sessions.date, 'M月d日(EEE)') : '—'}
                          &nbsp;{formatTime(slot.start_time)}–{formatTime(slot.end_time)}
                        </span>
                      </div>

                      {/* Venture info */}
                      <p className="font-medium" style={{ color: 'var(--navy)' }}>{v?.name}</p>
                      <p className="text-xs" style={{ color: 'var(--navy)', opacity: 0.6 }}>{v?.contact_name}</p>
                    </div>

                    <div className="flex flex-col items-end gap-1 flex-shrink-0">
                      <SlotBadge status={slot.status} />
                      <ReminderBadge status={slot.reminder_status} />
                    </div>
                  </div>

                  {/* Doc status */}
                  <div className="flex items-center gap-4 mt-3 flex-wrap">
                    {[
                      { label: 'HP', ok: hasHp },
                      { label: 'プレゼン', ok: hasPres },
                      { label: '企業情報シート', ok: hasSheet },
                    ].map(d => (
                      <span key={d.label}
                        className={`text-xs flex items-center gap-1 ${d.ok ? 'text-green-700' : 'text-amber-700'}`}>
                        {d.ok ? '✓' : '✗'} {d.label}
                      </span>
                    ))}
                    {allDocs && slot.status === '確定' && (
                      <span className="text-xs text-green-700 bg-green-50 px-2 py-0.5 rounded">→ 照合済みへ変更可</span>
                    )}
                  </div>
                </div>

                <div className="border-t px-4 py-3" style={{ borderColor: 'var(--ruled)', background: 'var(--paper)' }}>
                  <VerificationActions
                    slotId={slot.id}
                    currentStatus={slot.status}
                    currentReminderStatus={slot.reminder_status}
                    canVerify={allDocs && slot.status === '確定'}
                    sessionDate={slot.sessions?.date}
                    notifiedAt={slot.notified_at ?? null}
                  />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
