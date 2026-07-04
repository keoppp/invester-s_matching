'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useForm, type Resolver } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { toast } from '@/components/ui/Toast';

const COLORS = ['#2d5b8a', '#5b3a8a', '#8a3a3a', '#2e7d5b', '#b07d22', '#c2342e', '#22304d', '#5b8a3a'];

const schema = z.object({
  name: z.string().min(1, '氏名は必須です'),
  org: z.string().optional(),
  role: z.string().optional(),
  email: z.string().email('正しいメールアドレスを入力してください').or(z.literal('')).optional(),
  phone: z.string().optional(),
  bio: z.string().optional(),
  tags: z.string().optional(),
  mode_default: z.enum(['対面', 'オンライン', 'どちらでも']),
  online_note: z.string().optional(),
  color: z.string(),
});
type FormData = z.infer<typeof schema>;

const inp = "w-full rounded-lg px-3 py-2 text-sm border outline-none focus:ring-2 focus:ring-blue-200";
const inpStyle = { background: 'var(--paper)', borderColor: 'var(--ruled)', color: 'var(--navy)' };
const lbl = "block text-xs font-medium mb-1";

export default function InvestorNewPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [color, setColor] = useState(COLORS[0]);

  const { register, handleSubmit, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(schema) as Resolver<FormData>,
    defaultValues: { mode_default: 'どちらでも', color: COLORS[0] },
  });

  async function onSubmit(data: FormData) {
    setLoading(true);
    const res = await fetch('/api/investors', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...data, color }),
    });
    const json = await res.json().catch(() => ({}));
    if (res.ok) {
      toast('投資家を追加しました');
      router.push(`/investors/${json.id}`);
    } else {
      toast(json.error ?? '追加に失敗しました', 'error');
    }
    setLoading(false);
  }

  return (
    <div className="p-4 md:p-6 max-w-2xl">
      <div className="flex items-center gap-3 mb-6">
        <Link href="/investors" className="p-2 rounded-lg hover:bg-gray-100">
          <ArrowLeft size={16} style={{ color: 'var(--navy)' }} />
        </Link>
        <h1 className="font-heading text-2xl" style={{ color: 'var(--navy)' }}>投資家を追加</h1>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <div className="rounded-xl border p-5 space-y-4" style={{ background: 'var(--card)', borderColor: 'var(--ruled)' }}>
          <h2 className="text-xs font-medium" style={{ color: 'var(--navy)', opacity: 0.6 }}>基本情報</h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="md:col-span-2">
              <label className={lbl} style={{ color: 'var(--navy)' }}>氏名 *</label>
              <input {...register('name')} className={inp} style={inpStyle} />
              {errors.name && <p className="text-xs text-red-600 mt-1">{errors.name.message}</p>}
            </div>
            <div>
              <label className={lbl} style={{ color: 'var(--navy)' }}>所属機関・組織名</label>
              <input {...register('org')} className={inp} style={inpStyle} placeholder="○○キャピタル株式会社" />
            </div>
            <div>
              <label className={lbl} style={{ color: 'var(--navy)' }}>役職・肩書</label>
              <input {...register('role')} className={inp} style={inpStyle} placeholder="マネージングパートナー" />
            </div>
            <div>
              <label className={lbl} style={{ color: 'var(--navy)' }}>メールアドレス</label>
              <input type="email" {...register('email')} className={inp} style={inpStyle} />
              {errors.email && <p className="text-xs text-red-600 mt-1">{errors.email.message}</p>}
            </div>
            <div>
              <label className={lbl} style={{ color: 'var(--navy)' }}>電話番号</label>
              <input type="tel" {...register('phone')} className={inp} style={inpStyle} />
            </div>
            <div className="md:col-span-2">
              <label className={lbl} style={{ color: 'var(--navy)' }}>紹介文</label>
              <textarea {...register('bio')} rows={3} className={inp} style={inpStyle}
                placeholder="投資領域、投資ステージ、支援内容など" />
            </div>
            <div>
              <label className={lbl} style={{ color: 'var(--navy)' }}>投資領域タグ（カンマ区切り）</label>
              <input {...register('tags')} className={inp} style={inpStyle} placeholder="IT, SaaS, B2B" />
            </div>
            <div>
              <label className={lbl} style={{ color: 'var(--navy)' }}>面談形式</label>
              <select {...register('mode_default')} className={inp} style={inpStyle}>
                <option value="どちらでも">どちらでも可</option>
                <option value="対面">対面希望</option>
                <option value="オンライン">オンライン希望</option>
              </select>
            </div>
            <div className="md:col-span-2">
              <label className={lbl} style={{ color: 'var(--navy)' }}>表示カラー</label>
              <div className="flex gap-2 mt-1">
                {COLORS.map(c => (
                  <button key={c} type="button" onClick={() => setColor(c)}
                    className="w-8 h-8 rounded-full border-2 transition-transform hover:scale-110"
                    style={{ background: c, borderColor: color === c ? 'var(--navy)' : 'transparent' }} />
                ))}
              </div>
            </div>
          </div>
        </div>

        <div className="flex gap-3">
          <Link href="/investors"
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
