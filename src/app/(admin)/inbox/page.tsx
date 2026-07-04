import { createClient } from '@/lib/supabase/server';
import { formatDate } from '@/lib/utils';
import { VentureBadge } from '@/components/ui/Badge';
import InboxActions from '@/components/admin/InboxActions';
import Link from 'next/link';
import { Inbox, FileText, Globe, Presentation, FileSpreadsheet, CheckCircle, XCircle } from 'lucide-react';
import type { Venture } from '@/lib/types';

export default async function InboxPage() {
  const supabase = await createClient();

  const { data: ventures } = await supabase
    .from('ventures')
    .select('*')
    .order('created_at', { ascending: false });

  const { data: investors } = await supabase
    .from('investors')
    .select('id, name, org, color')
    .eq('is_active', true)
    .order('name');

  const pending = ventures?.filter(v => v.status === '未対応') ?? [];
  const others = ventures?.filter(v => v.status !== '未対応') ?? [];

  return (
    <div className="p-4 md:p-6 max-w-4xl">
      <div className="mb-6">
        <h1 className="font-heading text-2xl" style={{ color: 'var(--navy)' }}>申込受付</h1>
        <p className="text-sm mt-1" style={{ color: 'var(--navy)', opacity: 0.6 }}>
          公開サイトからの申込を確認し、マッチング判断を行います
        </p>
      </div>

      {/* Pending */}
      <section className="mb-8">
        <div className="flex items-center gap-2 mb-3">
          <h2 className="text-sm font-medium" style={{ color: 'var(--navy)' }}>未対応</h2>
          <span className="font-mono-jp text-xs px-2 py-0.5 rounded-full bg-amber-100 text-amber-800">
            {pending.length}件
          </span>
        </div>
        {pending.length ? (
          <div className="space-y-3">
            {pending.map(v => (
              <VentureCard key={v.id} venture={v} investors={investors ?? []} />
            ))}
          </div>
        ) : (
          <div className="rounded-xl border p-8 text-center" style={{ background: 'var(--card)', borderColor: 'var(--ruled)' }}>
            <Inbox size={28} className="mx-auto mb-2" style={{ color: 'var(--navy)', opacity: 0.3 }} />
            <p className="text-sm" style={{ color: 'var(--navy)', opacity: 0.5 }}>未対応の申込はありません</p>
          </div>
        )}
      </section>

      {/* Others */}
      {others.length > 0 && (
        <section>
          <h2 className="text-sm font-medium mb-3" style={{ color: 'var(--navy)', opacity: 0.6 }}>対応済み・その他</h2>
          <div className="space-y-2">
            {others.map(v => (
              <VentureCard key={v.id} venture={v} investors={investors ?? []} compact />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

function DocIcon({ label, present }: { label: string; present: boolean }) {
  const Icon = label === 'HP' ? Globe : label === 'プレゼン' ? Presentation : FileSpreadsheet;
  return (
    <span className={`flex items-center gap-1 text-xs ${present ? 'text-green-700' : 'text-gray-400'}`}>
      {present ? <CheckCircle size={12} /> : <XCircle size={12} />}
      {label}
    </span>
  );
}

function VentureCard({ venture, investors, compact = false }: {
  venture: Venture; investors: any[]; compact?: boolean
}) {
  const docs = venture.docs as any;
  const hasHp = !!(venture.hp || docs?.hp);
  const hasPres = !!(venture.pres_file_url || docs?.pres);
  const hasSheet = !!(venture.sheet_file_url || docs?.sheet);
  const allDocs = hasHp && hasPres && hasSheet;

  return (
    <div className="rounded-xl border overflow-hidden" style={{ background: 'var(--card)', borderColor: 'var(--ruled)' }}>
      <div className="p-4">
        <div className="flex items-start gap-3 flex-wrap">
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <Link href={`/ventures/${venture.id}`}
                className="font-medium hover:underline" style={{ color: 'var(--navy)' }}>
                {venture.name}
              </Link>
              <VentureBadge status={venture.status} />
              {venture.ref_no && (
                <span className="font-mono-jp text-xs" style={{ color: 'var(--navy)', opacity: 0.4 }}>
                  {venture.ref_no}
                </span>
              )}
            </div>
            <p className="text-xs mt-0.5" style={{ color: 'var(--navy)', opacity: 0.6 }}>
              {venture.contact_name} ・ {venture.email}
            </p>
            {!compact && venture.biz_summary && (
              <p className="text-sm mt-2 line-clamp-2" style={{ color: 'var(--navy)', opacity: 0.8 }}>
                {venture.biz_summary}
              </p>
            )}
          </div>
          <div className="text-xs" style={{ color: 'var(--navy)', opacity: 0.5 }}>
            {formatDate(venture.created_at, 'M/d HH:mm')}
          </div>
        </div>

        {!compact && (
          <div className="flex items-center gap-4 mt-3">
            <div className="flex items-center gap-3">
              <DocIcon label="HP" present={hasHp} />
              <DocIcon label="プレゼン" present={hasPres} />
              <DocIcon label="企業情報" present={hasSheet} />
            </div>
            {allDocs && (
              <span className="text-xs text-green-700 bg-green-50 px-2 py-0.5 rounded">資料3点揃い</span>
            )}
          </div>
        )}
      </div>

      {!compact && venture.status === '未対応' && (
        <div className="border-t px-4 py-3" style={{ borderColor: 'var(--ruled)', background: 'var(--paper)' }}>
          <InboxActions ventureId={venture.id} ventureName={venture.name} investors={investors} />
        </div>
      )}
    </div>
  );
}
