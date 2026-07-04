'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useForm, type Resolver } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { toast } from '@/components/ui/Toast';
import { ChevronDown, Save } from 'lucide-react';
import type { Venture } from '@/lib/types';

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

export default function VentureEditForm({ venture }: { venture: Venture }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);

  const avail = venture.availability ?? {};

  const { register, handleSubmit, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(schema) as Resolver<FormData>,
    defaultValues: {
      name: venture.name,
      contact_name: venture.contact_name,
      email: venture.email,
      phone: venture.phone ?? '',
      hp: venture.hp ?? '',
      biz_summary: venture.biz_summary ?? '',
      founded: venture.founded ?? '',
      capital: venture.capital != null ? String(venture.capital / 10000) : '',
      employees: venture.employees != null ? String(venture.employees) : '',
      revenue_latest: venture.revenue_latest != null ? String(venture.revenue_latest / 10000) : '',
      timing: avail.timing ?? '',
      mode: avail.mode ?? 'どちらでも',
      note: avail.note ?? '',
      status: venture.status,
    },
  });

  async function onSubmit(data: FormData) {
    setSaving(true);
    const res = await fetch(`/api/ventures/${venture.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    if (res.ok) {
      toast('保存しました');
      router.refresh();
      setOpen(false);
    } else {
      const j = await res.json().catch(() => ({}));
      toast(j.error ?? '保存に失敗しました', 'error');
    }
    setSaving(false);
  }

  return (
    <section className="rounded-xl border overflow-hidden" style={{ background: 'var(--card)', borderColor: 'var(--ruled)' }}>
      <button onClick={() => setOpen(o => !o)}
        className="w-full flex items-center justify-between px-4 py-3 text-sm font-medium"
        style={{ color: 'var(--navy)' }}>
        情報を編集
        <ChevronDown size={16} className={`transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>

      {open && (
        <form onSubmit={handleSubmit(onSubmit)} className="border-t px-4 pb-4 pt-4 space-y-4"
          style={{ borderColor: 'var(--ruled)' }}>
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
              <label className={lbl} style={{ color: 'var(--navy)' }}>HP URL</label>
              <input type="url" {...register('hp')} className={inp} style={inpStyle} placeholder="https://" />
              {errors.hp && <p className="text-xs text-red-600 mt-1">{errors.hp.message}</p>}
            </div>
            <div className="md:col-span-2">
              <label className={lbl} style={{ color: 'var(--navy)' }}>事業概要</label>
              <textarea {...register('biz_summary')} rows={3} className={inp} style={inpStyle} />
            </div>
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
            <div>
              <label className={lbl} style={{ color: 'var(--navy)' }}>直近売上（万円/年）</label>
              <input type="number" {...register('revenue_latest')} className={inp} style={inpStyle} />
            </div>
            <div>
              <label className={lbl} style={{ color: 'var(--navy)' }}>希望時期</label>
              <input {...register('timing')} className={inp} style={inpStyle} />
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

          <button type="submit" disabled={saving}
            className="w-full flex items-center justify-center gap-2 rounded-xl py-2.5 text-sm font-medium text-white disabled:opacity-50"
            style={{ background: 'var(--navy)' }}>
            <Save size={14} />{saving ? '保存中…' : '変更を保存'}
          </button>
        </form>
      )}
    </section>
  );
}
