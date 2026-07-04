'use client';

import { useState } from 'react';
import { useForm, useFieldArray, type Resolver } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { createClient } from '@/lib/supabase/client';
import { countSlots } from '@/lib/utils';
import { CheckCircle, Plus, Trash2, Info, ArrowRight } from 'lucide-react';

const sessionSchema = z.object({
  date: z.string().min(1, '日付を入力してください'),
  start_time: z.string().min(1, '開始時刻を入力してください'),
  end_time: z.string().min(1, '終了時刻を入力してください'),
  slot_minutes: z.number().refine(v => [30, 45, 60, 90].includes(v)),
  venue: z.string().optional(),
  is_online: z.boolean().default(false),
  zoom_url: z.string().url('正しいURLを入力してください').or(z.literal('')).optional(),
});

const schema = z.object({
  name: z.string().min(1, '氏名を入力してください'),
  org: z.string().optional(),
  role: z.string().optional(),
  email: z.string().email('正しいメールアドレスを入力してください').optional().or(z.literal('')),
  phone: z.string().optional(),
  bio: z.string().optional(),
  tags: z.string().optional(),
  mode_default: z.enum(['対面', 'オンライン', 'どちらでも']),
  online_note: z.string().optional(),
  sessions: z.array(sessionSchema).min(1, '少なくとも1つの開催日程を追加してください'),
});
type FormData = z.infer<typeof schema>;

const inputClass = "w-full rounded-lg px-3 py-2 text-sm border outline-none focus:ring-2 focus:ring-blue-200";
const inputStyle = { background: 'white', borderColor: '#e0ddd3', color: '#22304d' };

export default function InvestorRegisterPage() {
  const [submitted, setSubmitted] = useState(false);
  const [refNos, setRefNos] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const supabase = createClient();

  const { register, control, handleSubmit, watch, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(schema) as Resolver<FormData>,
    defaultValues: {
      mode_default: 'どちらでも',
      sessions: [{ date: '', start_time: '', end_time: '', slot_minutes: 45, is_online: false }],
    },
  });

  const { fields, append, remove } = useFieldArray({ control, name: 'sessions' });
  const sessionValues = watch('sessions');

  async function onSubmit(data: FormData) {
    setLoading(true);

    // Create or find investor
    const tags = data.tags ? data.tags.split(/[,、\s]+/).filter(Boolean) : [];

    const { data: investor, error: invError } = await supabase
      .from('investors')
      .insert({
        name: data.name,
        org: data.org || null,
        role: data.role || null,
        email: data.email || null,
        phone: data.phone || null,
        bio: data.bio || null,
        tags,
        mode_default: data.mode_default,
        online_note: data.online_note || null,
      })
      .select('id')
      .single();

    if (invError || !investor) {
      alert('登録に失敗しました。時間を置いて再試行してください。');
      setLoading(false);
      return;
    }

    const generatedRefs: string[] = [];

    for (const sess of data.sessions) {
      const { data: session, error: sessError } = await supabase
        .from('sessions')
        .insert({
          investor_id: investor.id,
          date: sess.date,
          start_time: sess.start_time,
          end_time: sess.end_time,
          slot_minutes: sess.slot_minutes,
          venue: sess.venue || null,
          is_online: sess.is_online,
          zoom_url: sess.zoom_url || null,
        })
        .select('id')
        .single();

      if (!sessError && session) {
        // Auto-generate slots
        const slotCount = countSlots(sess.start_time, sess.end_time, sess.slot_minutes);
        const slots = [];
        let current = new Date(`2000-01-01T${sess.start_time}`);
        for (let i = 0; i < slotCount; i++) {
          const end = new Date(current.getTime() + sess.slot_minutes * 60000);
          slots.push({
            session_id: session.id,
            start_time: current.toTimeString().slice(0, 8),
            end_time: end.toTimeString().slice(0, 8),
            status: '空き',
          });
          current = end;
        }
        if (slots.length > 0) {
          await supabase.from('slots').insert(slots);
        }
        generatedRefs.push(sess.date);
      }
    }

    setRefNos(generatedRefs);
    setSubmitted(true);
    setLoading(false);
  }

  if (submitted) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4">
        <div className="max-w-md w-full text-center">
          <div className="w-16 h-16 rounded-full bg-green-100 flex items-center justify-center mx-auto mb-4">
            <CheckCircle size={32} className="text-green-700" />
          </div>
          <h1 className="font-heading text-2xl mb-2" style={{ color: '#22304d' }}>登録が完了しました</h1>
          <p className="text-sm mb-4" style={{ color: '#22304d', opacity: 0.7 }}>
            プロフィールと{refNos.length}件の開催日程を登録しました。<br />
            事務局が企業とのマッチングを進めます。
          </p>
          <a href="/"
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border text-sm"
            style={{ borderColor: '#e0ddd3', color: '#22304d' }}>
            トップページへ
          </a>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto px-4 py-10">
      <div className="mb-8">
        <h1 className="font-heading text-3xl mb-2" style={{ color: '#22304d' }}>投資家プロフィール・日程登録</h1>
        <p className="text-sm" style={{ color: '#22304d', opacity: 0.6 }}>
          プロフィールはベンチャー企業向けサイトに掲載されます。開催日程を登録するとシステムが自動的にマッチングを行います。
        </p>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
        {/* Profile section */}
        <div className="rounded-xl border p-6 space-y-4" style={{ background: 'white', borderColor: '#e0ddd3' }}>
          <h2 className="font-medium" style={{ color: '#22304d' }}>プロフィール</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="md:col-span-2">
              <label className="block text-xs font-medium mb-1" style={{ color: '#22304d' }}>氏名 *</label>
              <input {...register('name')} className={inputClass} style={inputStyle} />
              {errors.name && <p className="text-xs text-red-600 mt-1">{errors.name.message}</p>}
            </div>
            <div>
              <label className="block text-xs font-medium mb-1" style={{ color: '#22304d' }}>所属機関・組織名</label>
              <input {...register('org')} className={inputClass} style={inputStyle} placeholder="○○キャピタル株式会社" />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1" style={{ color: '#22304d' }}>役職・肩書</label>
              <input {...register('role')} className={inputClass} style={inputStyle} placeholder="マネージングパートナー" />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1" style={{ color: '#22304d' }}>メールアドレス</label>
              <input type="email" {...register('email')} className={inputClass} style={inputStyle} />
              {errors.email && <p className="text-xs text-red-600 mt-1">{errors.email.message}</p>}
            </div>
            <div>
              <label className="block text-xs font-medium mb-1" style={{ color: '#22304d' }}>電話番号</label>
              <input type="tel" {...register('phone')} className={inputClass} style={inputStyle} />
            </div>
            <div className="md:col-span-2">
              <label className="block text-xs font-medium mb-1" style={{ color: '#22304d' }}>
                紹介文（ベンチャー企業サイトに掲載されます）
              </label>
              <textarea {...register('bio')} rows={4} className={inputClass} style={inputStyle}
                placeholder="投資領域、投資ステージ、支援内容など" />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1" style={{ color: '#22304d' }}>投資領域タグ（カンマ区切り）</label>
              <input {...register('tags')} className={inputClass} style={inputStyle} placeholder="IT, SaaS, B2B" />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1" style={{ color: '#22304d' }}>面談形式</label>
              <select {...register('mode_default')} className={inputClass} style={inputStyle}>
                <option value="どちらでも">どちらでも可</option>
                <option value="対面">対面希望</option>
                <option value="オンライン">オンライン希望</option>
              </select>
            </div>
          </div>
        </div>

        {/* Sessions section */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-medium" style={{ color: '#22304d' }}>
              開催日程 <span className="text-red-600">*</span>
            </h2>
            <button type="button"
              onClick={() => append({ date: '', start_time: '', end_time: '', slot_minutes: 45, is_online: false })}
              className="flex items-center gap-1.5 text-sm px-3 py-1.5 rounded-lg border"
              style={{ borderColor: '#e0ddd3', color: '#22304d' }}>
              <Plus size={14} />日程を追加
            </button>
          </div>

          {fields.map((field, index) => {
            const sess = sessionValues?.[index];
            const slotCount = sess?.start_time && sess?.end_time && sess?.slot_minutes
              ? countSlots(sess.start_time, sess.end_time, sess.slot_minutes) : 0;

            return (
              <div key={field.id} className="rounded-xl border p-4 space-y-3" style={{ background: 'white', borderColor: '#e0ddd3' }}>
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium" style={{ color: '#22304d' }}>日程 {index + 1}</span>
                  {fields.length > 1 && (
                    <button type="button" onClick={() => remove(index)} className="p-1 rounded hover:bg-red-50 text-red-400">
                      <Trash2 size={14} />
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                  <div className="col-span-2 md:col-span-2">
                    <label className="block text-xs mb-1" style={{ color: '#22304d', opacity: 0.7 }}>開催日 *</label>
                    <input type="date" {...register(`sessions.${index}.date`)}
                      className={inputClass} style={inputStyle} />
                  </div>
                  <div>
                    <label className="block text-xs mb-1" style={{ color: '#22304d', opacity: 0.7 }}>開始</label>
                    <input type="time" {...register(`sessions.${index}.start_time`)}
                      className={`${inputClass} font-mono-jp`} style={inputStyle} />
                  </div>
                  <div>
                    <label className="block text-xs mb-1" style={{ color: '#22304d', opacity: 0.7 }}>終了</label>
                    <input type="time" {...register(`sessions.${index}.end_time`)}
                      className={`${inputClass} font-mono-jp`} style={inputStyle} />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs mb-1" style={{ color: '#22304d', opacity: 0.7 }}>1枠の長さ</label>
                    <select {...register(`sessions.${index}.slot_minutes`, { valueAsNumber: true })}
                      className={`${inputClass} font-mono-jp`} style={inputStyle}>
                      <option value="30">30分</option>
                      <option value="45">45分</option>
                      <option value="60">60分</option>
                      <option value="90">90分</option>
                    </select>
                    {slotCount > 0 && (
                      <p className="text-xs mt-1 flex items-center gap-1" style={{ color: '#2d5b8a' }}>
                        <Info size={11} />{slotCount}枠が生成されます
                      </p>
                    )}
                  </div>
                  <div>
                    <label className="block text-xs mb-1" style={{ color: '#22304d', opacity: 0.7 }}>会場名</label>
                    <input {...register(`sessions.${index}.venue`)}
                      className={inputClass} style={inputStyle}
                      placeholder="渋谷オフィス等" />
                  </div>
                </div>

                <label className="flex items-center gap-2 text-sm cursor-pointer">
                  <input type="checkbox" {...register(`sessions.${index}.is_online`)} className="rounded" />
                  <span style={{ color: '#22304d' }}>オンライン開催</span>
                </label>
              </div>
            );
          })}
          {errors.sessions && <p className="text-xs text-red-600">{errors.sessions.message}</p>}
        </div>

        <button type="submit" disabled={loading}
          className="w-full flex items-center justify-center gap-2 rounded-xl py-3 text-base font-medium text-white disabled:opacity-50"
          style={{ background: '#22304d' }}>
          {loading ? '登録中…' : '登録する'}
          <ArrowRight size={16} />
        </button>
      </form>
    </div>
  );
}
