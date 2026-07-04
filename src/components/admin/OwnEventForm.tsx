'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import { toast } from '@/components/ui/Toast';
import { Plus, X } from 'lucide-react';

export default function OwnEventForm() {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({ date: '', start_time: '', end_time: '', label: '' });
  const router = useRouter();
  const supabase = createClient();

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!form.date || !form.start_time || !form.end_time || !form.label) return;
    setLoading(true);
    const { error } = await supabase.from('own_events').insert({
      date: form.date,
      start_time: form.start_time,
      end_time: form.end_time,
      label: form.label,
      source: '手動',
      busy: true,
    });
    if (error) {
      toast('保存に失敗しました', 'error');
    } else {
      toast('予定を追加しました');
      setOpen(false);
      setForm({ date: '', start_time: '', end_time: '', label: '' });
      router.refresh();
    }
    setLoading(false);
  }

  if (!open) {
    return (
      <button onClick={() => setOpen(true)}
        className="flex items-center gap-2 text-sm px-3 py-2 rounded-lg border hover:bg-gray-50"
        style={{ borderColor: 'var(--ruled)', color: 'var(--navy)' }}>
        <Plus size={14} />
        代表の予定を追加
      </button>
    );
  }

  return (
    <div className="rounded-xl border p-4" style={{ background: 'var(--card)', borderColor: 'var(--ruled)' }}>
      <div className="flex items-center justify-between mb-3">
        <h3 className="text-sm font-medium" style={{ color: 'var(--navy)' }}>代表の予定を追加</h3>
        <button onClick={() => setOpen(false)}><X size={16} style={{ color: 'var(--navy)' }} /></button>
      </div>
      <form onSubmit={onSubmit} className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <input type="date" value={form.date} onChange={e => setForm(f => ({...f, date: e.target.value}))}
          className="rounded-lg px-3 py-2 text-sm border font-mono-jp col-span-2 md:col-span-1"
          style={{ background: 'var(--paper)', borderColor: 'var(--ruled)', color: 'var(--navy)' }}
          required />
        <input type="time" value={form.start_time} onChange={e => setForm(f => ({...f, start_time: e.target.value}))}
          className="rounded-lg px-3 py-2 text-sm border font-mono-jp"
          style={{ background: 'var(--paper)', borderColor: 'var(--ruled)', color: 'var(--navy)' }}
          required />
        <input type="time" value={form.end_time} onChange={e => setForm(f => ({...f, end_time: e.target.value}))}
          className="rounded-lg px-3 py-2 text-sm border font-mono-jp"
          style={{ background: 'var(--paper)', borderColor: 'var(--ruled)', color: 'var(--navy)' }}
          required />
        <input type="text" value={form.label} onChange={e => setForm(f => ({...f, label: e.target.value}))}
          placeholder="予定のタイトル"
          className="rounded-lg px-3 py-2 text-sm border col-span-2 md:col-span-1"
          style={{ background: 'var(--paper)', borderColor: 'var(--ruled)', color: 'var(--navy)' }}
          required />
        <button type="submit" disabled={loading}
          className="col-span-2 md:col-span-1 rounded-lg py-2 text-sm font-medium text-white disabled:opacity-50"
          style={{ background: 'var(--navy)' }}>
          {loading ? '保存中…' : '追加する'}
        </button>
      </form>
    </div>
  );
}
