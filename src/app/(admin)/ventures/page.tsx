import { createClient } from '@/lib/supabase/server';
import Link from 'next/link';
import { formatDate } from '@/lib/utils';
import { VentureBadge } from '@/components/ui/Badge';
import { Plus, Building2, Search } from 'lucide-react';

export default async function VenturesPage() {
  const supabase = await createClient();
  const { data: ventures } = await supabase
    .from('ventures')
    .select('id, name, contact_name, email, status, ref_no, created_at, docs, hp, pres_file_url, sheet_file_url')
    .order('created_at', { ascending: false });

  const counts = {
    '未対応': ventures?.filter(v => v.status === '未対応').length ?? 0,
    '提案待ち': ventures?.filter(v => v.status === '提案待ち').length ?? 0,
    'マッチング済み': ventures?.filter(v => v.status === 'マッチング済み').length ?? 0,
    '見送り': ventures?.filter(v => v.status === '見送り').length ?? 0,
  };

  return (
    <div className="p-4 md:p-6 max-w-4xl">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="font-heading text-2xl" style={{ color: 'var(--navy)' }}>企業・資料</h1>
          <p className="text-sm mt-1" style={{ color: 'var(--navy)', opacity: 0.6 }}>申込企業の管理と資料照合</p>
        </div>
        <Link href="/ventures/new"
          className="flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium text-white"
          style={{ background: 'var(--navy)' }}>
          <Plus size={16} />手動追加
        </Link>
      </div>

      {/* Status summary */}
      <div className="grid grid-cols-4 gap-2 mb-6">
        {Object.entries(counts).map(([status, count]) => (
          <div key={status} className="rounded-lg border p-3 text-center"
            style={{ background: 'var(--card)', borderColor: 'var(--ruled)' }}>
            <p className="font-mono-jp text-xl font-bold" style={{ color: 'var(--navy)' }}>{count}</p>
            <p className="text-xs mt-0.5" style={{ color: 'var(--navy)', opacity: 0.6 }}>{status}</p>
          </div>
        ))}
      </div>

      {/* Ventures list */}
      <div className="space-y-2">
        {ventures?.map((v: any) => {
          const docs = v.docs ?? {};
          const hasHp = !!(v.hp || docs.hp);
          const hasPres = !!(v.pres_file_url || docs.pres);
          const hasSheet = !!(v.sheet_file_url || docs.sheet);
          const docScore = [hasHp, hasPres, hasSheet].filter(Boolean).length;

          return (
            <Link key={v.id} href={`/ventures/${v.id}`}
              className="flex items-center gap-4 rounded-xl border p-4 hover:shadow-sm transition-shadow"
              style={{ background: 'var(--card)', borderColor: 'var(--ruled)' }}>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <p className="font-medium" style={{ color: 'var(--navy)' }}>{v.name}</p>
                  <VentureBadge status={v.status} />
                  {v.ref_no && (
                    <span className="font-mono-jp text-xs opacity-40" style={{ color: 'var(--navy)' }}>{v.ref_no}</span>
                  )}
                </div>
                <p className="text-xs mt-0.5 opacity-60" style={{ color: 'var(--navy)' }}>{v.contact_name}</p>
              </div>
              <div className="flex items-center gap-2 flex-shrink-0">
                <div className="flex gap-1">
                  {[hasHp, hasPres, hasSheet].map((ok, i) => (
                    <div key={i} className="w-2 h-2 rounded-full" style={{ background: ok ? '#2e7d5b' : '#e0ddd3' }} />
                  ))}
                </div>
                <span className="text-xs font-mono-jp" style={{ color: 'var(--navy)', opacity: 0.5 }}>
                  {docScore}/3
                </span>
              </div>
              <div className="text-xs flex-shrink-0" style={{ color: 'var(--navy)', opacity: 0.5 }}>
                {formatDate(v.created_at, 'M/d')}
              </div>
            </Link>
          );
        })}
        {!ventures?.length && (
          <div className="rounded-xl border p-8 text-center" style={{ background: 'var(--card)', borderColor: 'var(--ruled)' }}>
            <Building2 size={28} className="mx-auto mb-2" style={{ color: 'var(--navy)', opacity: 0.3 }} />
            <p className="text-sm" style={{ color: 'var(--navy)', opacity: 0.5 }}>企業がありません</p>
          </div>
        )}
      </div>
    </div>
  );
}
