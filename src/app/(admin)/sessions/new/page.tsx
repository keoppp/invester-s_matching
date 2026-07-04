'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useForm, type Resolver } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { createClient } from '@/lib/supabase/client';
import { countSlots, generateSlots } from '@/lib/utils';
import { toast } from '@/components/ui/Toast';
import Link from 'next/link';
import { ArrowLeft, Info } from 'lucide-react';
import type { Investor } from '@/lib/types';

const schema = z.object({
  investor_id: z.string().uuid('投資家を選択してください'),
  date: z.string().min(1, '開催日を選択してください'),
  start_time: z.string().min(1, '開始時刻を入力してください'),
  end_time: z.string().min(1, '終了時刻を入力してください'),
  slot_minutes: z.number().refine(v => [30, 45, 60, 90].includes(v), '枠の長さを選択してください'),
  venue: z.string().optional(),
  is_online: z.boolean().default(false),
  zoom_url: z.string().url('正しいURLを入力してください').or(z.literal('')).optional(),
}).refine(d => d.start_time < d.end_time, {
  message: '終了時刻は開始時刻より後にしてください',
  path: ['end_time'],
});
type FormData = z.infer<typeof schema>;

export default function NewSessionPage() {
  const router = useRouter();
  const supabase = createClient();
  const [investors, setInvestors] = useState<Investor[]>([]);
  const [loading, setLoading] = useState(false);
  const [slotPreview, setSlotPreview] = useState(0);

  const { register, handleSubmit, watch, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(schema) as Resolver<FormData>,
    defaultValues: { slot_minutes: 45, is_online: false },
  });

  const [startTime, endTime, slotMinutes] = watch(['start_time', 'end_time', 'slot_minutes']);

  useEffect(() => {
    supabase.from('investors').select('*').eq('is_active', true).order('name')
      .then(({ data }) => setInvestors(data ?? []));
  }, []);

  useEffect(() => {
    if (startTime && endTime && slotMinutes) {
      setSlotPreview(countSlots(startTime, endTime, slotMinutes));
    }
  }, [startTime, endTime, slotMinutes]);

  async function onSubmit(data: FormData) {
    setLoading(true);
    const { data: session, error } = await supabase
      .from('sessions')
      .insert({
        investor_id: data.investor_id,
        date: data.date,
        start_time: data.start_time,
        end_time: data.end_time,
        slot_minutes: data.slot_minutes,
        venue: data.venue || null,
        is_online: data.is_online,
        zoom_url: data.zoom_url || null,
      })
      .select()
      .single();

    if (error || !session) {
      toast('保存に失敗しました', 'error');
      setLoading(false);
      return;
    }

    // Auto-generate slots
    const slots = generateSlots(session.id, data.start_time, data.end_time, data.slot_minutes);
    if (slots.length > 0) {
      await supabase.from('slots').insert(slots);
    }

    toast('商談会を作成しました');
    router.push(`/sessions/${session.id}`);
  }

  return (
    <div className="p-4 md:p-6 max-w-2xl">
      <div className="flex items-center gap-3 mb-6">
        <Link href="/sessions" className="p-2 rounded-lg hover:bg-gray-100">
          <ArrowLeft size={16} style={{ color: 'var(--navy)' }} />
        </Link>
        <h1 className="font-heading text-2xl" style={{ color: 'var(--navy)' }}>商談会を作成</h1>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
        <div className="rounded-xl border p-4 space-y-4" style={{ background: 'var(--card)', borderColor: 'var(--ruled)' }}>
          <h2 className="text-sm font-medium" style={{ color: 'var(--navy)' }}>基本情報</h2>

          <div>
            <label className="block text-xs font-medium mb-1" style={{ color: 'var(--navy)' }}>投資家 *</label>
            <select {...register('investor_id')}
              className="w-full rounded-lg px-3 py-2 text-sm border"
              style={{ background: 'var(--paper)', borderColor: 'var(--ruled)', color: 'var(--navy)' }}>
              <option value="">投資家を選択してください</option>
              {investors.map(inv => (
                <option key={inv.id} value={inv.id}>{inv.name} {inv.org ? `(${inv.org})` : ''}</option>
              ))}
            </select>
            {errors.investor_id && <p className="text-xs text-red-600 mt-1">{errors.investor_id.message}</p>}
          </div>

          <div>
            <label className="block text-xs font-medium mb-1" style={{ color: 'var(--navy)' }}>開催日 *</label>
            <input type="date" {...register('date')}
              className="w-full rounded-lg px-3 py-2 text-sm border font-mono-jp"
              style={{ background: 'var(--paper)', borderColor: 'var(--ruled)', color: 'var(--navy)' }} />
            {errors.date && <p className="text-xs text-red-600 mt-1">{errors.date.message}</p>}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium mb-1" style={{ color: 'var(--navy)' }}>開始時刻 *</label>
              <input type="time" {...register('start_time')}
                className="w-full rounded-lg px-3 py-2 text-sm border font-mono-jp"
                style={{ background: 'var(--paper)', borderColor: 'var(--ruled)', color: 'var(--navy)' }} />
              {errors.start_time && <p className="text-xs text-red-600 mt-1">{errors.start_time.message}</p>}
            </div>
            <div>
              <label className="block text-xs font-medium mb-1" style={{ color: 'var(--navy)' }}>終了時刻 *</label>
              <input type="time" {...register('end_time')}
                className="w-full rounded-lg px-3 py-2 text-sm border font-mono-jp"
                style={{ background: 'var(--paper)', borderColor: 'var(--ruled)', color: 'var(--navy)' }} />
              {errors.end_time && <p className="text-xs text-red-600 mt-1">{errors.end_time.message}</p>}
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium mb-1" style={{ color: 'var(--navy)' }}>1枠の長さ *</label>
            <select {...register('slot_minutes', { valueAsNumber: true })}
              className="w-full rounded-lg px-3 py-2 text-sm border font-mono-jp"
              style={{ background: 'var(--paper)', borderColor: 'var(--ruled)', color: 'var(--navy)' }}>
              <option value="30">30分</option>
              <option value="45">45分</option>
              <option value="60">60分</option>
              <option value="90">90分</option>
            </select>
            {slotPreview > 0 && (
              <p className="text-xs mt-1 flex items-center gap-1" style={{ color: '#2d5b8a' }}>
                <Info size={12} />
                この設定で <strong>{slotPreview}枠</strong>が自動生成されます
              </p>
            )}
          </div>
        </div>

        <div className="rounded-xl border p-4 space-y-4" style={{ background: 'var(--card)', borderColor: 'var(--ruled)' }}>
          <h2 className="text-sm font-medium" style={{ color: 'var(--navy)' }}>会場・形式</h2>

          <div className="flex items-center gap-3">
            <input type="checkbox" id="is_online" {...register('is_online')}
              className="rounded" />
            <label htmlFor="is_online" className="text-sm" style={{ color: 'var(--navy)' }}>
              オンライン開催
            </label>
          </div>

          <div>
            <label className="block text-xs font-medium mb-1" style={{ color: 'var(--navy)' }}>会場（対面の場合）</label>
            <input type="text" {...register('venue')}
              className="w-full rounded-lg px-3 py-2 text-sm border"
              style={{ background: 'var(--paper)', borderColor: 'var(--ruled)', color: 'var(--navy)' }}
              placeholder="〇〇会議室、渋谷オフィス など" />
          </div>

          <div>
            <label className="block text-xs font-medium mb-1" style={{ color: 'var(--navy)' }}>Zoom URL（オンラインの場合）</label>
            <input type="url" {...register('zoom_url')}
              className="w-full rounded-lg px-3 py-2 text-sm border font-mono-jp"
              style={{ background: 'var(--paper)', borderColor: 'var(--ruled)', color: 'var(--navy)' }}
              placeholder="https://zoom.us/j/..." />
            {errors.zoom_url && <p className="text-xs text-red-600 mt-1">{errors.zoom_url.message}</p>}
          </div>
        </div>

        <div className="flex gap-3">
          <Link href="/sessions"
            className="flex-1 text-center rounded-lg py-2.5 text-sm border"
            style={{ borderColor: 'var(--ruled)', color: 'var(--navy)' }}>
            キャンセル
          </Link>
          <button type="submit" disabled={loading}
            className="flex-1 rounded-lg py-2.5 text-sm font-medium text-white disabled:opacity-50"
            style={{ background: 'var(--navy)' }}>
            {loading ? '作成中…' : '商談会を作成する'}
          </button>
        </div>
      </form>
    </div>
  );
}
