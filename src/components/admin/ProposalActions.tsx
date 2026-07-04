'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { toast } from '@/components/ui/Toast';
import { CheckCircle, XCircle } from 'lucide-react';

interface Props {
  proposalId: string;
  slotId: string | null;
  ventureId: string;
}

export default function ProposalActions({ proposalId, slotId, ventureId }: Props) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  async function patch(action: 'approve' | 'decline') {
    setLoading(true);
    const res = await fetch(`/api/proposals/${proposalId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action }),
    });
    if (res.ok) {
      toast(action === 'approve' ? '提案を承認しました' : '見送りにしました');
      router.refresh();
    } else {
      const j = await res.json().catch(() => ({}));
      toast(j.error ?? '更新に失敗しました', 'error');
    }
    setLoading(false);
  }

  return (
    <div className="flex items-center gap-2">
      <button onClick={() => patch('approve')} disabled={loading}
        className="flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-lg text-white disabled:opacity-50"
        style={{ background: '#2e7d5b' }}>
        <CheckCircle size={12} />承認する
      </button>
      <button onClick={() => patch('decline')} disabled={loading}
        className="flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-lg border disabled:opacity-50"
        style={{ borderColor: '#c2342e', color: '#c2342e' }}>
        <XCircle size={12} />見送り
      </button>
    </div>
  );
}
