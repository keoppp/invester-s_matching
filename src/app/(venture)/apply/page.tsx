'use client';

import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { CheckCircle, ArrowRight, ArrowLeft, Upload } from 'lucide-react';

const DAY_OPTIONS = [
  { value: 0, label: '日' }, { value: 1, label: '月' }, { value: 2, label: '火' },
  { value: 3, label: '水' }, { value: 4, label: '木' }, { value: 5, label: '金' }, { value: 6, label: '土' },
];

const step1Schema = z.object({
  name: z.string().min(1, '会社名を入力してください'),
  contact_name: z.string().min(1, '担当者名を入力してください'),
  email: z.string().email('正しいメールアドレスを入力してください'),
  phone: z.string().optional(),
  founded: z.string().optional(),
  capital: z.string().optional(),
  employees: z.string().optional(),
});

const step2Schema = z.object({
  biz_summary: z.string().min(10, '10文字以上で事業概要を入力してください'),
  revenue_latest: z.string().optional(),
});

const step3Schema = z.object({
  hp: z.string().url('正しいURLを入力してください').or(z.literal('')).optional(),
});

const step4Schema = z.object({
  timing: z.string().min(1, '希望時期を入力してください'),
  mode: z.enum(['対面', 'オンライン', 'どちらでも']),
  days: z.array(z.number()).optional(),
  note: z.string().optional(),
});

type Step1 = z.infer<typeof step1Schema>;
type Step2 = z.infer<typeof step2Schema>;
type Step3 = z.infer<typeof step3Schema>;
type Step4 = z.infer<typeof step4Schema>;

const STEPS = ['会社情報', '事業内容', '資料', '面談希望', '確認'];

export default function ApplyPage() {
  const [step, setStep] = useState(0);
  const [formData, setFormData] = useState<any>({});
  const [presFile, setPresFile] = useState<File | null>(null);
  const [sheetFile, setSheetFile] = useState<File | null>(null);
  const [selectedDays, setSelectedDays] = useState<number[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [refNo, setRefNo] = useState('');

  const form1 = useForm<Step1>({ resolver: zodResolver(step1Schema) });
  const form2 = useForm<Step2>({ resolver: zodResolver(step2Schema) });
  const form3 = useForm<Step3>({ resolver: zodResolver(step3Schema) });
  const form4 = useForm<Step4>({ resolver: zodResolver(step4Schema), defaultValues: { mode: 'どちらでも' } });

  function nextStep(data: any) {
    setFormData((prev: any) => ({ ...prev, ...data }));
    setStep(s => s + 1);
  }

  async function onSubmit(data: Step4) {
    setSubmitting(true);
    const allData = { ...formData, ...data };

    // Upload files if any
    let presUrl = null;
    let sheetUrl = null;

    if (presFile) {
      const fd = new FormData();
      fd.append('file', presFile);
      fd.append('type', 'pres');
      const res = await fetch('/api/upload', { method: 'POST', body: fd });
      if (res.ok) {
        const { path } = await res.json();
        presUrl = path;
      }
    }

    if (sheetFile) {
      const fd = new FormData();
      fd.append('file', sheetFile);
      fd.append('type', 'sheet');
      const res = await fetch('/api/upload', { method: 'POST', body: fd });
      if (res.ok) {
        const { path } = await res.json();
        sheetUrl = path;
      }
    }

    const res = await fetch('/api/apply', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ...allData,
        days: selectedDays,
        presUrl,
        sheetUrl,
      }),
    });

    if (!res.ok) {
      alert('送信に失敗しました。時間を置いて再試行してください。');
    } else {
      const { ref_no } = await res.json();
      setRefNo(ref_no ?? '');
      setStep(5);
    }
    setSubmitting(false);
  }

  const inputClass = "w-full rounded-lg px-3 py-2 text-sm border outline-none focus:ring-2 focus:ring-blue-200";
  const inputStyle = { background: 'white', borderColor: '#e0ddd3', color: '#22304d' };
  const labelClass = "block text-xs font-medium mb-1";
  const labelStyle = { color: '#22304d' };

  // Success screen
  if (step === 5) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4">
        <div className="max-w-md w-full text-center">
          <div className="w-16 h-16 rounded-full bg-green-100 flex items-center justify-center mx-auto mb-4">
            <CheckCircle size={32} className="text-green-700" />
          </div>
          <h1 className="font-heading text-2xl mb-4" style={{ color: '#22304d' }}>申込を受け付けました</h1>

          {refNo && (
            <div className="rounded-xl border-2 p-5 mb-4" style={{ borderColor: '#22304d', background: '#f4f2ec' }}>
              <p className="text-xs font-medium mb-2" style={{ color: '#22304d', opacity: 0.6 }}>受付番号</p>
              <p className="font-mono-jp text-3xl font-bold tracking-widest mb-3" style={{ color: '#22304d' }}>
                {refNo}
              </p>
              <div className="rounded-lg p-3 text-xs text-left" style={{ background: '#fff8e8', border: '1px solid #e8c870' }}>
                <p className="font-medium mb-0.5" style={{ color: '#8a6020' }}>
                  ⚠ この受付番号は申込状況の確認に必要です
                </p>
                <p style={{ color: '#8a6020', opacity: 0.85 }}>
                  スクリーンショットまたはメモでお控えください。
                </p>
              </div>
            </div>
          )}

          <p className="text-sm mb-6" style={{ color: '#22304d', opacity: 0.7 }}>
            事務局が申込内容を確認し、最適な投資家を選定した上でご連絡いたします。通常3〜5営業日以内にご連絡します。
          </p>
          <div className="flex flex-col gap-3">
            <a href="/confirm"
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium text-white"
              style={{ background: '#22304d' }}>
              申込状況を確認する
            </a>
            <a href="/" className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg border text-sm"
              style={{ borderColor: '#e0ddd3', color: '#22304d' }}>
              トップページへ戻る
            </a>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto px-4 py-10">
      <div className="mb-8 text-center">
        <h1 className="font-heading text-3xl mb-2" style={{ color: '#22304d' }}>面談申込フォーム</h1>
        <p className="text-sm" style={{ color: '#22304d', opacity: 0.6 }}>
          事務局が内容を確認し、最適な投資家をご提案します
        </p>
      </div>

      {/* Step indicator */}
      <div className="flex items-center mb-8">
        {STEPS.map((s, i) => (
          <div key={s} className="flex items-center flex-1">
            <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-medium flex-shrink-0 ${
              i < step ? 'bg-green-600 text-white' :
              i === step ? 'text-white' : 'bg-gray-200 text-gray-500'
            }`} style={i === step ? { background: '#22304d' } : {}}>
              {i < step ? <CheckCircle size={14} /> : i + 1}
            </div>
            <div className="flex-1 mx-1">
              {i < STEPS.length - 1 && (
                <div className="h-0.5 rounded" style={{ background: i < step ? '#22c55e' : '#e0ddd3' }} />
              )}
            </div>
          </div>
        ))}
      </div>
      <p className="text-center text-sm font-medium mb-6" style={{ color: '#22304d' }}>{STEPS[step]}</p>

      {/* Step 0: 会社情報 */}
      {step === 0 && (
        <form onSubmit={form1.handleSubmit(nextStep)} className="space-y-4">
          <div className="rounded-xl border p-6 space-y-4" style={{ background: 'white', borderColor: '#e0ddd3' }}>
            <div><label className={labelClass} style={labelStyle}>会社名 *</label>
              <input {...form1.register('name')} className={inputClass} style={inputStyle} />
              {form1.formState.errors.name && <p className="text-xs text-red-600 mt-1">{form1.formState.errors.name.message}</p>}
            </div>
            <div><label className={labelClass} style={labelStyle}>担当者名 *</label>
              <input {...form1.register('contact_name')} className={inputClass} style={inputStyle} />
              {form1.formState.errors.contact_name && <p className="text-xs text-red-600 mt-1">{form1.formState.errors.contact_name.message}</p>}
            </div>
            <div><label className={labelClass} style={labelStyle}>メールアドレス *</label>
              <input type="email" {...form1.register('email')} className={inputClass} style={inputStyle} />
              {form1.formState.errors.email && <p className="text-xs text-red-600 mt-1">{form1.formState.errors.email.message}</p>}
            </div>
            <div><label className={labelClass} style={labelStyle}>電話番号</label>
              <input type="tel" {...form1.register('phone')} className={inputClass} style={inputStyle} />
            </div>
            <div className="grid grid-cols-3 gap-3">
              <div><label className={labelClass} style={labelStyle}>設立年月</label>
                <input type="month" {...form1.register('founded')} className={inputClass} style={inputStyle} />
              </div>
              <div><label className={labelClass} style={labelStyle}>資本金（万円）</label>
                <input type="number" {...form1.register('capital')} className={inputClass} style={inputStyle} placeholder="1000" />
              </div>
              <div><label className={labelClass} style={labelStyle}>従業員数</label>
                <input type="number" {...form1.register('employees')} className={inputClass} style={inputStyle} placeholder="10" />
              </div>
            </div>
          </div>
          <StepButtons step={step} setStep={setStep} />
        </form>
      )}

      {/* Step 1: 事業内容 */}
      {step === 1 && (
        <form onSubmit={form2.handleSubmit(nextStep)} className="space-y-4">
          <div className="rounded-xl border p-6 space-y-4" style={{ background: 'white', borderColor: '#e0ddd3' }}>
            <div>
              <label className={labelClass} style={labelStyle}>事業概要 *</label>
              <p className="text-xs mb-2" style={{ color: '#22304d', opacity: 0.5 }}>どんな事業か、市場規模、競合優位性などを簡潔にご記入ください</p>
              <textarea {...form2.register('biz_summary')} rows={6}
                className={inputClass} style={inputStyle}
                placeholder="例：中小企業向けのクラウド型受発注管理SaaSを開発・提供しています。月次ARR○百万円、成長率前年比150%..." />
              {form2.formState.errors.biz_summary && <p className="text-xs text-red-600 mt-1">{form2.formState.errors.biz_summary.message}</p>}
            </div>
            <div>
              <label className={labelClass} style={labelStyle}>直近の売上（万円/年）</label>
              <input type="number" {...form2.register('revenue_latest')} className={inputClass} style={inputStyle} placeholder="5000" />
            </div>
          </div>
          <StepButtons step={step} setStep={setStep} />
        </form>
      )}

      {/* Step 2: 資料 */}
      {step === 2 && (
        <form onSubmit={form3.handleSubmit(d => nextStep({ ...d, presFile, sheetFile }))} className="space-y-4">
          <div className="rounded-xl border p-6 space-y-5" style={{ background: 'white', borderColor: '#e0ddd3' }}>
            <p className="text-xs p-3 rounded-lg" style={{ background: '#f4f2ec', color: '#22304d' }}>
              ※ 挨拶文・宛名は不要です。資料は事務局と投資家のみが確認します。一部未提出でも申込いただけます（資料が揃った時点で面談確定となります）。
            </p>
            <div>
              <label className={labelClass} style={labelStyle}>① 会社ホームページ URL</label>
              <input type="url" {...form3.register('hp')} className={inputClass} style={inputStyle}
                placeholder="https://example.co.jp" />
              {form3.formState.errors.hp && <p className="text-xs text-red-600 mt-1">{form3.formState.errors.hp.message}</p>}
            </div>
            <div>
              <label className={labelClass} style={labelStyle}>② 会社・事業プレゼン資料</label>
              <label className="flex items-center gap-3 p-4 rounded-lg border-2 border-dashed cursor-pointer hover:bg-gray-50"
                style={{ borderColor: presFile ? '#22c55e' : '#e0ddd3' }}>
                <Upload size={20} style={{ color: presFile ? '#22c55e' : '#9ca3af' }} />
                <div>
                  <p className="text-sm" style={{ color: '#22304d' }}>
                    {presFile ? presFile.name : 'ファイルを選択またはドラッグ'}
                  </p>
                  <p className="text-xs" style={{ color: '#22304d', opacity: 0.5 }}>PDF, PowerPoint, Keynote (最大20MB)</p>
                </div>
                <input type="file" className="hidden"
                  accept=".pdf,.ppt,.pptx,.key"
                  onChange={e => setPresFile(e.target.files?.[0] ?? null)} />
              </label>
            </div>
            <div>
              <label className={labelClass} style={labelStyle}>③ 企業情報シート</label>
              <p className="text-xs mb-2" style={{ color: '#22304d', opacity: 0.5 }}>
                財務情報・株主構成等を記載。
                <a href="#" className="underline ml-1" style={{ color: '#2d5b8a' }}>テンプレートをダウンロード</a>
              </p>
              <label className="flex items-center gap-3 p-4 rounded-lg border-2 border-dashed cursor-pointer hover:bg-gray-50"
                style={{ borderColor: sheetFile ? '#22c55e' : '#e0ddd3' }}>
                <Upload size={20} style={{ color: sheetFile ? '#22c55e' : '#9ca3af' }} />
                <div>
                  <p className="text-sm" style={{ color: '#22304d' }}>
                    {sheetFile ? sheetFile.name : 'ファイルを選択またはドラッグ'}
                  </p>
                  <p className="text-xs" style={{ color: '#22304d', opacity: 0.5 }}>PDF, Excel (最大10MB)</p>
                </div>
                <input type="file" className="hidden"
                  accept=".pdf,.xls,.xlsx"
                  onChange={e => setSheetFile(e.target.files?.[0] ?? null)} />
              </label>
            </div>
          </div>
          <StepButtons step={step} setStep={setStep} />
        </form>
      )}

      {/* Step 3: 面談希望 */}
      {step === 3 && (
        <form onSubmit={form4.handleSubmit(onSubmit)} className="space-y-4">
          <div className="rounded-xl border p-6 space-y-4" style={{ background: 'white', borderColor: '#e0ddd3' }}>
            <div>
              <label className={labelClass} style={labelStyle}>希望時期 *</label>
              <input {...form4.register('timing')} className={inputClass} style={inputStyle}
                placeholder="例：2025年4月以降、なるべく早め、など" />
              {form4.formState.errors.timing && <p className="text-xs text-red-600 mt-1">{form4.formState.errors.timing.message}</p>}
            </div>
            <div>
              <label className={labelClass} style={labelStyle}>面談形式の希望</label>
              <select {...form4.register('mode')} className={inputClass} style={inputStyle}>
                <option value="どちらでも">どちらでも</option>
                <option value="対面">対面希望</option>
                <option value="オンライン">オンライン希望</option>
              </select>
            </div>
            <div>
              <label className={labelClass} style={labelStyle}>希望曜日（複数選択可）</label>
              <div className="flex gap-2 mt-1 flex-wrap">
                {DAY_OPTIONS.map(d => (
                  <button key={d.value} type="button"
                    onClick={() => setSelectedDays(prev =>
                      prev.includes(d.value) ? prev.filter(x => x !== d.value) : [...prev, d.value]
                    )}
                    className={`w-10 h-10 rounded-lg text-sm font-medium border transition-colors ${
                      selectedDays.includes(d.value) ? 'text-white border-transparent' : ''
                    }`}
                    style={selectedDays.includes(d.value) ? { background: '#22304d', borderColor: '#22304d' } : { borderColor: '#e0ddd3', color: '#22304d' }}>
                    {d.label}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <label className={labelClass} style={labelStyle}>その他ご要望・備考</label>
              <textarea {...form4.register('note')} rows={3} className={inputClass} style={inputStyle}
                placeholder="特に希望する投資家の領域、面談のゴール、その他ご要望など" />
            </div>
          </div>
          <StepButtons step={step} setStep={setStep} loading={submitting} isLast />
        </form>
      )}

      {/* Step 4: 確認 */}
      {step === 4 && (
        <div className="space-y-4">
          <div className="rounded-xl border p-6" style={{ background: 'white', borderColor: '#e0ddd3' }}>
            <h3 className="font-medium mb-4" style={{ color: '#22304d' }}>入力内容の確認</h3>
            <dl className="space-y-2 text-sm">
              <div className="flex gap-3"><dt className="w-28 flex-shrink-0 opacity-60" style={{ color: '#22304d' }}>会社名</dt><dd style={{ color: '#22304d' }}>{formData.name}</dd></div>
              <div className="flex gap-3"><dt className="w-28 flex-shrink-0 opacity-60" style={{ color: '#22304d' }}>担当者名</dt><dd style={{ color: '#22304d' }}>{formData.contact_name}</dd></div>
              <div className="flex gap-3"><dt className="w-28 flex-shrink-0 opacity-60" style={{ color: '#22304d' }}>メール</dt><dd style={{ color: '#22304d' }}>{formData.email}</dd></div>
              <div className="flex gap-3"><dt className="w-28 flex-shrink-0 opacity-60" style={{ color: '#22304d' }}>事業概要</dt><dd className="line-clamp-3" style={{ color: '#22304d' }}>{formData.biz_summary}</dd></div>
              <div className="flex gap-3"><dt className="w-28 flex-shrink-0 opacity-60" style={{ color: '#22304d' }}>希望時期</dt><dd style={{ color: '#22304d' }}>{formData.timing}</dd></div>
              <div className="flex gap-3"><dt className="w-28 flex-shrink-0 opacity-60" style={{ color: '#22304d' }}>面談形式</dt><dd style={{ color: '#22304d' }}>{formData.mode}</dd></div>
            </dl>
            <div className="mt-4 p-3 rounded-lg text-xs" style={{ background: '#f4f2ec', color: '#22304d' }}>
              <p>上記の内容で申込を送信します。送信後、事務局より最適な投資家をご提案いたします。</p>
            </div>
          </div>
          <div className="flex gap-3">
            <button onClick={() => setStep(3)}
              className="flex-1 flex items-center justify-center gap-2 rounded-lg py-3 text-sm border"
              style={{ borderColor: '#e0ddd3', color: '#22304d' }}>
              <ArrowLeft size={14} />戻る
            </button>
            <button onClick={form4.handleSubmit(onSubmit)} disabled={submitting}
              className="flex-1 flex items-center justify-center gap-2 rounded-lg py-3 text-sm font-medium text-white disabled:opacity-50"
              style={{ background: '#22304d' }}>
              {submitting ? '送信中…' : '申込を送信する'} <ArrowRight size={14} />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function StepButtons({ step, setStep, loading = false, isLast = false }: {
  step: number; setStep: (s: number) => void; loading?: boolean; isLast?: boolean
}) {
  return (
    <div className="flex gap-3">
      {step > 0 && (
        <button type="button" onClick={() => setStep(step - 1)}
          className="flex-1 flex items-center justify-center gap-2 rounded-lg py-3 text-sm border"
          style={{ borderColor: '#e0ddd3', color: '#22304d' }}>
          <ArrowLeft size={14} />戻る
        </button>
      )}
      <button type="submit" disabled={loading}
        className="flex-1 flex items-center justify-center gap-2 rounded-lg py-3 text-sm font-medium text-white disabled:opacity-50"
        style={{ background: '#22304d' }}>
        {loading ? '送信中…' : isLast ? '確認画面へ' : '次へ'} <ArrowRight size={14} />
      </button>
    </div>
  );
}
