'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useForm, type Resolver } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { toast } from '@/components/ui/Toast';

const schema = z.object({
  name: z.string().min(1, '会社名は必須です'),
  contact_name: z.string().min(1, '担当者名は必須です'),
  email: z.string().email('正しいメールアドレスを入力してください'),
  phone: z.string().optional(),
  hp: z.string().url('正しいURLを入力してください').or(z.literal('')).optional(),
  biz_summary: z.string().optional(),
  founded: z.string().optional(),
  capital: z.string().optional(),
  employees: z.string().optional(),
  revenue_latest: z.string().optional(),
  timing: z.string().optional(),
  mode: z.enum(['対面', 'オンライン', 'どちらでも']),
  note: z.string().optional(),
  status: z.enum(['未対応', '提案待ち', 'マッチング済み', '見送り']),
});
type FormData = z.infer<typeof schema>;

const inp = "w-full rounded-lg px-3 py-2 text-sm border outline-none focus:ring-2 focus:ring-blue-200";
const inpStyle = { background: 'var(--paper)', borderColor: 'var(--ruled)', color: 'var(--navy)' };
const lbl = "block text-xs font-medium mb-1";

export default function VentureNewPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  const { register, handleSubmit, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(schema) as Resolver<FormData>,
    defaultValues: { mode: 'どちらでも', status: '未対応' },
  });

  async function onSubmit(data: FormData) {
    setLoading(true);
    const res = await fetch('/api/ventures', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    const json = await res.json().catch(() => ({}));
    if (res.ok) {
      toast(`企業を追加しました（${json.ref_no}）`);
      router.push(`/ventures/${json.id}`);
    } else {
      toast(json.error ?? '追加に失敗しました', 'error');
    }
    setLoading(false);
  }

  return (
    <div className="p-4 md:p-6 max-w-2xl">
      <div className="flex items-center gap-3 mb-6">
        <Link href="/ventures" className="p-2 rounded-lg hover:bg-gray-100">
          <ArrowLeft size={16} style={{ color: 'var(--navy)' }} />
        </Link>
        <h1 className="font-heading text-2xl" style={{ color: 'var(--navy)' }}>企業を手動追加</h1>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        {/* 連絡先 */}
        <div className="rounded-xl border p-5 space-y-4" style={{ background: 'var(--card)', borderColor: 'var(--ruled)' }}>
          <h2 className="text-xs font-medium" style={{ color: 'var(--navy)', opacity: 0.6 }}>連絡先</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="md:col-span-2">
              <label className={lbl} style={{ color: 'var(--navy)' }}>会社名 *</label>
              <input {...register('name')} className={inp} style={inpStyle} />
              {errors.name && <p className="text-xs text-red-600 mt-1">{errors.name.message}</p>}
            </div>
            <div>
              <label className={lbl} style={{ color: 'var(--navy)' }}>担当者名 *</label>
              <input {...register('contact_name')} className={inp} style={inpStyle} />
              {errors.contact_name && <p className="text-xs text-red-600 mt-1">{errors.contact_name.message}</p>}
            </div>
            <div>
              <label className={lbl} style={{ color: 'var(--navy)' }}>メールアドレス *</label>
              <input type="email" {...register('email')} className={inp} style={inpStyle} />
              {errors.email && <p className="text-xs text-red-600 mt-1">{errors.email.message}</p>}
            </div>
            <div>
              <label className={lbl} style={{ color: 'var(--navy)' }}>電話番号</label>
              <input type="tel" {...register('phone')} className={inp} style={inpStyle} />
            </div>
            <div>
              <label className={lbl} style={{ color: 'var(--navy)' }}>ホームページ URL</label>
              <input type="url" {...register('hp')} className={inp} style={inpStyle} placeholder="https://" />
              {errors.hp && <p className="text-xs text-red-600 mt-1">{errors.hp.message}</p>}
            </div>
          </div>
        </div>

        {/* 企業情報 */}
        <div className="rounded-xl border p-5 space-y-4" style={{ background: 'var(--card)', borderColor: 'var(--ruled)' }}>
          <h2 className="text-xs font-medium" style={{ color: 'var(--navy)', opacity: 0.6 }}>企業情報</h2>
          <div>
            <label className={lbl} style={{ color: 'var(--navy)' }}>事業概要</label>
            <textarea {...register('biz_summary')} rows={3} className={inp} style={inpStyle} />
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className={lbl} style={{ color: 'var(--navy)' }}>設立年月</label>
              <input type="month" {...register('founded')} className={inp} style={inpStyle} />
            </div>
            <div>
              <label className={lbl} style={{ color: 'var(--navy)' }}>資本金（万円）</label>
              <input type="number" {...register('capital')} className={inp} style={inpStyle} />
            </div>
            <div>
              <label className={lbl} style={{ color: 'var(--navy)' }}>従業員数</label>
              <input type="number" {...register('employees')} className={inp} style={inpStyle} />
            </div>
          </div>
          <div>
            <label className={lbl} style={{ color: 'var(--navy)' }}>直近の売上（万円/年）</label>
            <input type="number" {...register('revenue_latest')} className={inp} style={inpStyle} />
          </div>
        </div>

        {/* 面談希望・ステータス */}
        <div className="rounded-xl border p-5 space-y-4" style={{ background: 'var(--card)', borderColor: 'var(--ruled)' }}>
          <h2 className="text-xs font-medium" style={{ color: 'var(--navy)', opacity: 0.6 }}>面談希望・ステータス</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className={lbl} style={{ color: 'var(--navy)' }}>希望時期</label>
              <input {...register('timing')} className={inp} style={inpStyle} placeholder="例：2025年4月以降" />
            </div>
            <div>
              <label className={lbl} style={{ color: 'var(--navy)' }}>面談形式</label>
              <select {...register('mode')} className={inp} style={inpStyle}>
                <option value="どちらでも">どちらでも</option>
                <option value="対面">対面希望</option>
                <option value="オンライン">オンライン希望</option>
              </select>
            </div>
            <div>
              <label className={lbl} style={{ color: 'var(--navy)' }}>ステータス</label>
              <select {...register('status')} className={inp} style={inpStyle}>
                <option value="未対応">未対応</option>
                <option value="提案待ち">提案待ち</option>
                <option value="マッチング済み">マッチング済み</option>
                <option value="見送り">見送り</option>
              </select>
            </div>
            <div>
              <label className={lbl} style={{ color: 'var(--navy)' }}>備考</label>
              <input {...register('note')} className={inp} style={inpStyle} />
            </div>
          </div>
        </div>

        <div className="flex gap-3">
          <Link href="/ventures"
            className="flex-1 text-center rounded-lg py-2.5 text-sm border"
            style={{ borderColor: 'var(--ruled)', color: 'var(--navy)' }}>
            キャンセル
          </Link>
          <button type="submit" disabled={loading}
            className="flex-1 rounded-lg py-2.5 text-sm font-medium text-white disabled:opacity-50"
            style={{ background: 'var(--navy)' }}>
            {loading ? '追加中…' : '追加する'}
          </button>
        </div>
      </form>
    </div>
  );
}
