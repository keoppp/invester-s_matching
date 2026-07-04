'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { toast } from '@/components/ui/Toast';
import { CheckCircle, Bell, XCircle, Send } from 'lucide-react';
import { formatDate } from '@/lib/utils';
import type { SlotStatus, ReminderStatus } from '@/lib/types';

interface Props {
  slotId: string;
  currentStatus: SlotStatus;
  currentReminderStatus: ReminderStatus;
  canVerify: boolean;
  sessionDate?: string;
  notifiedAt?: string | null;
}

export default function VerificationActions({
  slotId, currentStatus, currentReminderStatus, canVerify, notifiedAt,
}: Props) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [localNotifiedAt, setLocalNotifiedAt] = useState(notifiedAt ?? null);

  async function patchSlot(body: Record<string, unknown>) {
    const res = await fetch(`/api/slots/${slotId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    return res.ok;
  }

  async function handle(body: Record<string, unknown>, successMsg: string) {
    setLoading(true);
    const ok = await patchSlot(body);
    if (ok) { toast(successMsg); router.refresh(); }
    else toast('更新に失敗しました', 'error');
    setLoading(false);
  }

  async function sendReminder() {
    setLoading(true);
    const res = await fetch('/api/reminders/send', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ slot_id: slotId }),
    });
    if (res.ok) { toast('リマインドを送信しました'); router.refresh(); }
    else toast('送信に失敗しました', 'error');
    setLoading(false);
  }

  async function sendNotification() {
    setLoading(true);
    const res = await fetch('/api/admin/notify-slot', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ slot_id: slotId }),
    });
    if (res.ok) {
      const { notified_at, webhook_sent } = await res.json();
      setLocalNotifiedAt(notified_at);
      toast(webhook_sent === false
        ? '連絡済みとして記録しました（Webhook未設定）'
        : '連絡しました');
      router.refresh();
    } else {
      toast('送信に失敗しました', 'error');
    }
    setLoading(false);
  }

  async function cancelSlot() {
    if (!confirm('この枠をキャンセルしますか？枠が空きに戻ります。')) return;
    await handle({ status: 'キャンセル' }, '枠をキャンセルしました');
  }

  return (
    <div className="flex items-center gap-2 flex-wrap">
      {canVerify && (
        <button onClick={() => handle({ status: '照合済み' }, '照合済みにしました')} disabled={loading}
          className="flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-lg text-white disabled:opacity-50"
          style={{ background: '#2e7d5b' }}>
          <CheckCircle size={12} />照合済みにする
        </button>
      )}

      {/* 連絡ボタン — 照合済みになった後に表示 */}
      {currentStatus === '照合済み' && (
        localNotifiedAt ? (
          <span className="flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-lg"
            style={{ background: '#f0fdf4', color: '#16a34a', border: '1px solid #bbf7d0' }}>
            <Send size={11} />
            連絡済み {formatDate(localNotifiedAt, 'M/d HH:mm')}
          </span>
        ) : (
          <button onClick={sendNotification} disabled={loading}
            className="flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-lg border disabled:opacity-50"
            style={{ borderColor: '#2d5b8a', color: '#2d5b8a' }}>
            <Send size={12} />連絡する
          </button>
        )
      )}

      {currentReminderStatus === '未送信' && (
        <button onClick={sendReminder} disabled={loading}
          className="flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-lg border disabled:opacity-50"
          style={{ borderColor: '#b07d22', color: '#b07d22' }}>
          <Bell size={12} />リマインドを送る
        </button>
      )}
      {currentReminderStatus === '送信済' && (
        <>
          <button onClick={() => handle({ reminder_status: '返信あり' }, '返信ありに更新しました')} disabled={loading}
            className="flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-lg border disabled:opacity-50"
            style={{ borderColor: '#2e7d5b', color: '#2e7d5b' }}>
            返信あり
          </button>
          <button onClick={() => handle({ reminder_status: '未返信' }, '未返信に更新しました')} disabled={loading}
            className="flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-lg border disabled:opacity-50"
            style={{ borderColor: '#b07d22', color: '#b07d22' }}>
            未返信
          </button>
        </>
      )}

      <button onClick={cancelSlot} disabled={loading}
        className="flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-lg border ml-auto disabled:opacity-50"
        style={{ borderColor: '#c2342e', color: '#c2342e' }}>
        <XCircle size={12} />キャンセル
      </button>
    </div>
  );
}
