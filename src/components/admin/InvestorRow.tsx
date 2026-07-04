'use client';

import Link from 'next/link';
import { Copy, Link2, CalendarDays } from 'lucide-react';
import { toast } from '@/components/ui/Toast';

interface InvestorRowProps {
  inv: {
    id: string;
    name: string;
    org?: string | null;
    color?: string | null;
    is_active: boolean;
    access_token?: string | null;
    sessions?: { id: string }[];
  };
}

export function InvestorRow({ inv }: InvestorRowProps) {
  async function copyUrl(e: React.MouseEvent) {
    e.preventDefault();
    e.stopPropagation();
    const url = `${window.location.origin}/investor/${inv.access_token}`;
    await navigator.clipboard.writeText(url);
    toast('URLをコピーしました');
  }

  return (
    <div className="flex items-center gap-2 rounded-xl border hover:shadow-sm transition-shadow"
      style={{ background: 'var(--card)', borderColor: 'var(--ruled)' }}>
      {/* Main clickable area → detail page */}
      <Link href={`/investors/${inv.id}`} className="flex items-center gap-4 flex-1 min-w-0 p-4">
        <div className="w-10 h-10 rounded-full flex items-center justify-center text-white font-medium flex-shrink-0"
          style={{ background: inv.color ?? '#22304d' }}>
          {inv.name.slice(0, 1)}
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <p className="font-medium" style={{ color: 'var(--navy)' }}>{inv.name}</p>
            {!inv.is_active && (
              <span className="text-xs px-1.5 py-0.5 rounded bg-gray-100 text-gray-500">非アクティブ</span>
            )}
          </div>
          {inv.org && <p className="text-xs opacity-60 truncate" style={{ color: 'var(--navy)' }}>{inv.org}</p>}
        </div>
        <div className="text-right flex-shrink-0">
          <p className="font-mono-jp text-sm" style={{ color: 'var(--navy)' }}>{inv.sessions?.length ?? 0}</p>
          <p className="text-xs opacity-50" style={{ color: 'var(--navy)' }}>商談会</p>
        </div>
      </Link>

      {/* Right-edge actions */}
      <div className="pr-3 flex items-center gap-2 flex-shrink-0">
        <Link href={`/investors/${inv.id}/calendar`}
          className="flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-lg border"
          style={{ borderColor: 'var(--ruled)', color: 'var(--navy)' }}>
          <CalendarDays size={12} />カレンダー
        </Link>
        {inv.access_token ? (
          <button onClick={copyUrl}
            className="flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-lg border"
            style={{ borderColor: 'var(--ruled)', color: 'var(--navy)' }}
            title={`/investor/${inv.access_token}`}>
            <Copy size={12} />URLコピー
          </button>
        ) : (
          <Link href={`/investors/${inv.id}`}
            className="flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-lg border"
            style={{ borderColor: '#f0a060', color: '#c06030', background: '#fff8f0' }}>
            <Link2 size={12} />URL未発行
          </Link>
        )}
      </div>
    </div>
  );
}

