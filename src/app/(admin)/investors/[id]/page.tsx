'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useForm, type Resolver } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import Link from 'next/link';
import { ArrowLeft, Save, ToggleLeft, ToggleRight, CalendarDays, Link2, RefreshCw, Copy } from 'lucide-react';
import { toast } from '@/components/ui/Toast';
import { createClient } from '@/lib/supabase/client';
import { use } from 'react';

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
});
type FormData = z.infer<typeof schema>;

const inp = "w-full rounded-lg px-3 py-2 text-sm border outline-none focus:ring-2 focus:ring-blue-200";
const inpStyle = { background: 'var(--paper)', borderColor: 'var(--ruled)', color: 'var(--navy)' };
const lbl = "block text-xs font-medium mb-1";

export default function InvestorDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const router = useRouter();
  const supabase = createClient();
  const [investor, setInvestor] = useState<any>(null);
  const [color, setColor] = useState(COLORS[0]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [origin, setOrigin] = useState('');

  const { register, handleSubmit, reset, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(schema) as Resolver<FormData>,
  });

  useEffect(() => { setOrigin(window.location.origin); }, []);

  useEffect(() => {
    supabase.from('investors').select('*').eq('id', id).single()
      .then(({ data }) => {
        if (!data) { router.push('/investors'); return; }
        setInvestor(data);
        setColor(data.color ?? COLORS[0]);
        reset({
          name: data.name,
          org: data.org ?? '',
          role: data.role ?? '',
          email: data.email ?? '',
          phone: data.phone ?? '',
          bio: data.bio ?? '',
          tags: (data.tags ?? []).join(', '),
          mode_default: data.mode_default ?? 'どちらでも',
          online_note: data.online_note ?? '',
        });
      });
  }, [id]);

  async function onSubmit(data: FormData) {
    setSaving(true);
    const res = await fetch(`/api/investors/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...data, color }),
    });
    if (res.ok) { toast('保存しました'); setInvestor((prev: any) => ({ ...prev, ...data, color })); }
    else toast('保存に失敗しました', 'error');
    setSaving(false);
  }

  async function regenerateToken() {
    const res = await fetch(`/api/admin/investors/${id}/regenerate-token`, { method: 'POST' });
    if (res.ok) {
      const { access_token } = await res.json();
      setInvestor((prev: any) => ({ ...prev, access_token }));
      toast('新しいURLを発行しました');
    } else toast('発行に失敗しました', 'error');
  }

  async function toggleActive() {
    if (!investor) return;
    const newVal = !investor.is_active;
    const res = await fetch(`/api/investors/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ is_active: newVal }),
    });
    if (res.ok) {
      setInvestor((prev: any) => ({ ...prev, is_active: newVal }));
      toast(newVal ? 'アクティブにしました' : '非アクティブにしました');
    } else toast('更新に失敗しました', 'error');
  }

  async function copyUrl() {
    const url = `${window.location.origin}/investor/${investor.access_token}`;
    await navigator.clipboard.writeText(url);
    toast('URLをコピーしました');
  }

  if (!investor) return <div className="p-6 text-sm" style={{ color: 'var(--navy)', opacity: 0.5 }}>読み込み中…</div>;

  return (
    <div className="p-4 md:p-6 max-w-2xl">
      <div className="flex items-center gap-3 mb-6">
        <Link href="/investors" className="p-2 rounded-lg hover:bg-gray-100">
          <ArrowLeft size={16} style={{ color: 'var(--navy)' }} />
        </Link>
        <div className="flex-1 flex items-center gap-3">
          <div className="w-9 h-9 rounded-full flex items-center justify-center text-white font-medium text-sm"
            style={{ background: color }}>
            {investor.name.slice(0, 1)}
          </div>
          <h1 className="font-heading text-2xl" style={{ color: 'var(--navy)' }}>{investor.name}</h1>
          {!investor.is_active && (
            <span className="text-xs px-2 py-0.5 rounded bg-gray-100 text-gray-500">非アクティブ</span>
          )}
        </div>
        <Link href={`/investors/${investor.id}/schedule`}
          className="flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-lg border"
          style={{ borderColor: 'var(--ruled)', color: 'var(--navy)' }}>
          <CalendarDays size={14} />商談会
        </Link>
        <button onClick={regenerateToken}
          className="flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-lg border"
          style={{
            borderColor: investor.access_token ? 'var(--ruled)' : '#f0a060',
            color: investor.access_token ? 'var(--navy)' : '#c06030',
            background: investor.access_token ? undefined : '#fff8f0',
          }}
          title={investor.access_token ? 'URLを再発行します（既存のURLは無効になります）' : '投資家向けURLを発行します'}>
          <RefreshCw size={14} />{investor.access_token ? 'URL再発行' : 'URL発行'}
        </button>
        <button onClick={toggleActive}
          className="flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-lg border"
          style={{ borderColor: 'var(--ruled)', color: 'var(--navy)' }}>
          {investor.is_active
            ? <><ToggleRight size={14} className="text-green-600" />アクティブ</>
            : <><ToggleLeft size={14} className="text-gray-400" />非アクティブ</>
          }
        </button>
      </div>

      {/* Investor URL */}
      {investor.access_token ? (
        <div className="rounded-xl border p-4 mb-4 flex items-center gap-3"
          style={{ background: 'var(--card)', borderColor: 'var(--ruled)' }}>
          <Link2 size={14} style={{ color: 'var(--navy)', opacity: 0.5, flexShrink: 0 }} />
          <span className="flex-1 text-xs font-mono truncate" style={{ color: 'var(--navy)', opacity: 0.7 }}>
            {origin}/investor/{investor.access_token}
          </span>
          <button type="button" onClick={copyUrl}
            className="flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-lg border flex-shrink-0"
            style={{ borderColor: 'var(--ruled)', color: 'var(--navy)' }}>
            <Copy size={12} />コピー
          </button>
        </div>
      ) : (
        <div className="rounded-xl border p-4 mb-4 flex items-center gap-3"
          style={{ background: '#fff8f0', borderColor: '#f0a060' }}>
          <Link2 size={14} style={{ color: '#c06030', flexShrink: 0 }} />
          <span className="flex-1 text-xs" style={{ color: '#c06030' }}>
            投資家用URLが未発行です。「URL発行」ボタンで発行してください。
          </span>
          <button type="button" onClick={regenerateToken}
            className="flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-lg flex-shrink-0 text-white"
            style={{ background: '#c06030' }}>
            <RefreshCw size={12} />URL発行
          </button>
        </div>
      )}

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
              <input {...register('org')} className={inp} style={inpStyle} />
            </div>
            <div>
              <label className={lbl} style={{ color: 'var(--navy)' }}>役職・肩書</label>
              <input {...register('role')} className={inp} style={inpStyle} />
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
              <textarea {...register('bio')} rows={3} className={inp} style={inpStyle} />
            </div>
            <div>
              <label className={lbl} style={{ color: 'var(--navy)' }}>投資領域タグ（カンマ区切り）</label>
              <input {...register('tags')} className={inp} style={inpStyle} />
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

        <button type="submit" disabled={saving}
          className="w-full flex items-center justify-center gap-2 rounded-xl py-2.5 text-sm font-medium text-white disabled:opacity-50"
          style={{ background: 'var(--navy)' }}>
          <Save size={14} />{saving ? '保存中…' : '変更を保存'}
        </button>
      </form>
    </div>
  );
}
