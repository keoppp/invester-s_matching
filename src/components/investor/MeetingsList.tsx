'use client';

import { useState, useEffect } from 'react';
import { format, parseISO } from 'date-fns';
import { ja } from 'date-fns/locale';
import { Video, MapPin, CalendarDays } from 'lucide-react';

interface Meeting {
  id: string;
  start_time: string;
  end_time: string;
  status: string;
  contact_name: string | null;
  sessions: {
    id: string;
    date: string;
    is_online: boolean;
    venue: string | null;
    zoom_url: string | null;
  };
  ventures: {
    id: string;
    name: string;
    contact_name: string;
    hp: string | null;
  } | null;
}

export default function MeetingsList({ token }: { token: string }) {
  const [meetings, setMeetings] = useState<Meeting[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch(`/api/investor/${token}/meetings`)
      .then(r => r.json())
      .then(d => setMeetings(Array.isArray(d) ? d : []))
      .finally(() => setLoading(false));
  }, [token]);

  if (loading) {
    return <p className="text-sm text-center py-8 opacity-40" style={{ color: '#22304d' }}>読み込み中…</p>;
  }

  if (!meetings.length) {
    return (
      <div className="rounded-xl border p-10 text-center" style={{ background: 'white', borderColor: '#e0ddd3' }}>
        <CalendarDays size={32} className="mx-auto mb-3 opacity-20" style={{ color: '#22304d' }} />
        <p className="text-sm opacity-50" style={{ color: '#22304d' }}>確定した商談はまだありません</p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {meetings.map(m => (
        <div key={m.id} className="rounded-xl border p-4" style={{ background: 'white', borderColor: '#e0ddd3' }}>
          <div className="flex items-start justify-between gap-3 flex-wrap">
            <div>
              <p className="font-medium" style={{ color: '#22304d' }}>
                {m.ventures?.name ?? '（企業未定）'}
              </p>
              <p className="text-xs mt-0.5 opacity-60" style={{ color: '#22304d' }}>
                担当: {m.ventures?.contact_name ?? m.contact_name ?? '—'}
              </p>
            </div>
            <span className="text-xs px-2 py-0.5 rounded flex-shrink-0"
              style={{ background: m.status === '照合済み' ? '#d1fae5' : '#dbeafe', color: m.status === '照合済み' ? '#065f46' : '#1e40af' }}>
              {m.status}
            </span>
          </div>
          <div className="mt-3 flex items-center gap-4 text-sm flex-wrap font-mono-jp" style={{ color: '#22304d' }}>
            <span>{format(parseISO(m.sessions.date), 'yyyy年M月d日(EEE)', { locale: ja })}</span>
            <span className="opacity-70">{m.start_time.slice(0, 5)}–{m.end_time.slice(0, 5)}</span>
            {m.sessions.is_online ? (
              <span className="flex items-center gap-1 text-xs opacity-70">
                <Video size={12} />オンライン
                {m.sessions.zoom_url && (
                  <a href={m.sessions.zoom_url} target="_blank" rel="noopener noreferrer"
                    className="underline ml-1" style={{ color: '#2d5b8a' }}>Zoom</a>
                )}
              </span>
            ) : m.sessions.venue ? (
              <span className="flex items-center gap-1 text-xs opacity-70">
                <MapPin size={12} />{m.sessions.venue}
              </span>
            ) : null}
          </div>
          {m.ventures?.hp && (
            <a href={m.ventures.hp} target="_blank" rel="noopener noreferrer"
              className="mt-1 inline-block text-xs underline opacity-50" style={{ color: '#22304d' }}>
              {m.ventures.hp}
            </a>
          )}
        </div>
      ))}
    </div>
  );
}
