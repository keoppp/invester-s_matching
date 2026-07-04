import { createClient } from '@/lib/supabase/server';
import { notFound } from 'next/navigation';
import { formatDate, formatCurrency } from '@/lib/utils';
import { VentureBadge } from '@/components/ui/Badge';
import SignedFileLink from '@/components/admin/SignedFileLink';
import VentureEditForm from '@/components/admin/VentureEditForm';
import Link from 'next/link';
import { ArrowLeft, Globe, Calendar, Building2 } from 'lucide-react';
import { DAY_LABELS } from '@/lib/types';
import type { Venture } from '@/lib/types';

const DL_ITEM = 'flex gap-3 py-2 border-b last:border-0 text-sm';
const DT = 'w-28 flex-shrink-0 text-xs pt-0.5';
const DD = 'flex-1 min-w-0';

export default async function VentureDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();

  const { data: venture } = await supabase
    .from('ventures')
    .select('*')
    .eq('id', id)
    .single();

  if (!venture) notFound();

  const v = venture as Venture;
  const avail = v.availability ?? {};
  const dayLabels = (avail.days ?? []).map((d: number) => DAY_LABELS[d]).join('・');

  return (
    <div className="p-4 md:p-6 max-w-3xl">
      {/* Header */}
      <div className="flex items-center gap-3 mb-6">
        <Link href="/ventures" className="p-2 rounded-lg hover:bg-gray-100">
          <ArrowLeft size={16} style={{ color: 'var(--navy)' }} />
        </Link>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <h1 className="font-heading text-2xl" style={{ color: 'var(--navy)' }}>{v.name}</h1>
            <VentureBadge status={v.status} />
            {v.ref_no && (
              <span className="font-mono-jp text-sm opacity-50" style={{ color: 'var(--navy)' }}>{v.ref_no}</span>
            )}
          </div>
          <p className="text-xs mt-0.5 opacity-60" style={{ color: 'var(--navy)' }}>
            申込: {formatDate(v.created_at, 'yyyy年M月d日 HH:mm')} ・ {v.source}
          </p>
        </div>
      </div>

      <div className="space-y-4">
        {/* 連絡先 */}
        <section className="rounded-xl border p-4" style={{ background: 'var(--card)', borderColor: 'var(--ruled)' }}>
          <h2 className="text-xs font-medium mb-3 flex items-center gap-1.5" style={{ color: 'var(--navy)', opacity: 0.6 }}>
            <Building2 size={13} />連絡先・基本情報
          </h2>
          <dl style={{ borderColor: 'var(--ruled)' }}>
            <div className={DL_ITEM} style={{ borderColor: 'var(--ruled)' }}>
              <dt className={DT} style={{ color: 'var(--navy)', opacity: 0.6 }}>担当者</dt>
              <dd className={DD} style={{ color: 'var(--navy)' }}>{v.contact_name}</dd>
            </div>
            <div className={DL_ITEM} style={{ borderColor: 'var(--ruled)' }}>
              <dt className={DT} style={{ color: 'var(--navy)', opacity: 0.6 }}>メール</dt>
              <dd className={DD}>
                <a href={`mailto:${v.email}`} className="hover:underline" style={{ color: 'var(--status-tentative)' }}>{v.email}</a>
              </dd>
            </div>
            {v.phone && (
              <div className={DL_ITEM} style={{ borderColor: 'var(--ruled)' }}>
                <dt className={DT} style={{ color: 'var(--navy)', opacity: 0.6 }}>電話</dt>
                <dd className={DD} style={{ color: 'var(--navy)' }}>{v.phone}</dd>
              </div>
            )}
            {v.founded && (
              <div className={DL_ITEM} style={{ borderColor: 'var(--ruled)' }}>
                <dt className={DT} style={{ color: 'var(--navy)', opacity: 0.6 }}>設立</dt>
                <dd className={DD} style={{ color: 'var(--navy)' }}>{v.founded}</dd>
              </div>
            )}
            {v.capital != null && (
              <div className={DL_ITEM} style={{ borderColor: 'var(--ruled)' }}>
                <dt className={DT} style={{ color: 'var(--navy)', opacity: 0.6 }}>資本金</dt>
                <dd className={DD} style={{ color: 'var(--navy)' }}>{formatCurrency(v.capital)}</dd>
              </div>
            )}
            {v.employees != null && (
              <div className={DL_ITEM} style={{ borderColor: 'var(--ruled)' }}>
                <dt className={DT} style={{ color: 'var(--navy)', opacity: 0.6 }}>従業員数</dt>
                <dd className={DD} style={{ color: 'var(--navy)' }}>{v.employees}名</dd>
              </div>
            )}
          </dl>
        </section>

        {/* 事業概要 */}
        {v.biz_summary && (
          <section className="rounded-xl border p-4" style={{ background: 'var(--card)', borderColor: 'var(--ruled)' }}>
            <h2 className="text-xs font-medium mb-3" style={{ color: 'var(--navy)', opacity: 0.6 }}>事業概要</h2>
            <p className="text-sm whitespace-pre-wrap" style={{ color: 'var(--navy)' }}>{v.biz_summary}</p>
            {v.revenue_latest != null && (
              <p className="text-xs mt-3 pt-3 border-t" style={{ color: 'var(--navy)', opacity: 0.6, borderColor: 'var(--ruled)' }}>
                直近売上: <span className="font-mono-jp">{formatCurrency(v.revenue_latest)}</span>
              </p>
            )}
          </section>
        )}

        {/* 資料 */}
        <section className="rounded-xl border p-4" style={{ background: 'var(--card)', borderColor: 'var(--ruled)' }}>
          <h2 className="text-xs font-medium mb-3" style={{ color: 'var(--navy)', opacity: 0.6 }}>提出資料</h2>
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <Globe size={13} style={{ color: 'var(--navy)', opacity: 0.4 }} />
              <span className="text-xs" style={{ color: 'var(--navy)', opacity: 0.6 }}>HP</span>
              {v.hp
                ? <a href={v.hp} target="_blank" rel="noopener noreferrer"
                    className="text-xs hover:underline truncate max-w-xs"
                    style={{ color: 'var(--status-tentative)' }}>{v.hp}</a>
                : <span className="text-xs text-gray-400">未提出</span>
              }
            </div>
            <div className="flex items-center gap-2">
              <span className="text-xs w-3 opacity-0">_</span>
              <SignedFileLink path={v.pres_file_url} label="会社・事業プレゼン資料" />
            </div>
            <div className="flex items-center gap-2">
              <span className="text-xs w-3 opacity-0">_</span>
              <SignedFileLink path={v.sheet_file_url} label="企業情報シート" />
            </div>
          </div>
        </section>

        {/* 面談希望 */}
        <section className="rounded-xl border p-4" style={{ background: 'var(--card)', borderColor: 'var(--ruled)' }}>
          <h2 className="text-xs font-medium mb-3 flex items-center gap-1.5" style={{ color: 'var(--navy)', opacity: 0.6 }}>
            <Calendar size={13} />面談希望
          </h2>
          <dl>
            <div className={DL_ITEM} style={{ borderColor: 'var(--ruled)' }}>
              <dt className={DT} style={{ color: 'var(--navy)', opacity: 0.6 }}>希望時期</dt>
              <dd className={DD} style={{ color: 'var(--navy)' }}>{avail.timing ?? '—'}</dd>
            </div>
            <div className={DL_ITEM} style={{ borderColor: 'var(--ruled)' }}>
              <dt className={DT} style={{ color: 'var(--navy)', opacity: 0.6 }}>形式</dt>
              <dd className={DD} style={{ color: 'var(--navy)' }}>{avail.mode ?? '—'}</dd>
            </div>
            {dayLabels && (
              <div className={DL_ITEM} style={{ borderColor: 'var(--ruled)' }}>
                <dt className={DT} style={{ color: 'var(--navy)', opacity: 0.6 }}>希望曜日</dt>
                <dd className={DD} style={{ color: 'var(--navy)' }}>{dayLabels}</dd>
              </div>
            )}
            {avail.note && (
              <div className={DL_ITEM} style={{ borderColor: 'var(--ruled)' }}>
                <dt className={DT} style={{ color: 'var(--navy)', opacity: 0.6 }}>備考</dt>
                <dd className={DD} style={{ color: 'var(--navy)' }}>{avail.note}</dd>
              </div>
            )}
          </dl>
        </section>

        {/* 編集フォーム */}
        <VentureEditForm venture={v} />
      </div>
    </div>
  );
}
