'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { toast } from '@/components/ui/Toast';
import { Zap, Loader2 } from 'lucide-react';

export default function GenerateProposalsButton() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  async function generate() {
    setLoading(true);
    const res = await fetch('/api/proposals/generate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({}),
    });
    const json = await res.json().catch(() => ({}));
    if (res.ok) {
      if (json.generated === 0) {
        toast(json.message ?? '新しい提案はありませんでした');
      } else {
        toast(`${json.generated}件の提案を生成しました`);
        router.refresh();
      }
    } else {
      toast(json.error ?? '生成に失敗しました', 'error');
    }
    setLoading(false);
  }

  return (
    <button onClick={generate} disabled={loading}
      className="flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium text-white disabled:opacity-50"
      style={{ background: '#22304d' }}>
      {loading ? <Loader2 size={14} className="animate-spin" /> : <Zap size={14} />}
      今すぐ生成
    </button>
  );
}
