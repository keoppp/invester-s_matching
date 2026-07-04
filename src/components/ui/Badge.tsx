import { cn } from '@/lib/utils';
import type { SlotStatus, VentureStatus, ReminderStatus } from '@/lib/types';

const slotStatusConfig: Record<SlotStatus, { bg: string; text: string; label: string }> = {
  '空き': { bg: 'bg-gray-100', text: 'text-gray-600', label: '空き' },
  '仮予約': { bg: 'bg-blue-100', text: 'text-blue-800', label: '仮予約' },
  '確定': { bg: 'bg-red-100', text: 'text-red-800', label: '確定' },
  '照合済み': { bg: 'bg-green-100', text: 'text-green-800', label: '照合済み' },
  'キャンセル': { bg: 'bg-gray-100', text: 'text-gray-500', label: 'キャンセル' },
};

const ventureStatusConfig: Record<VentureStatus, { bg: string; text: string }> = {
  '未対応': { bg: 'bg-gray-100', text: 'text-gray-600' },
  '提案待ち': { bg: 'bg-amber-100', text: 'text-amber-800' },
  'マッチング済み': { bg: 'bg-green-100', text: 'text-green-800' },
  '見送り': { bg: 'bg-gray-100', text: 'text-gray-500' },
};

const reminderStatusConfig: Record<ReminderStatus, { bg: string; text: string }> = {
  '未送信': { bg: 'bg-gray-100', text: 'text-gray-500' },
  '送信済': { bg: 'bg-blue-100', text: 'text-blue-700' },
  '返信あり': { bg: 'bg-green-100', text: 'text-green-800' },
  '未返信': { bg: 'bg-amber-100', text: 'text-amber-800' },
};

export function SlotBadge({ status }: { status: SlotStatus }) {
  const cfg = slotStatusConfig[status];
  return (
    <span className={cn('inline-flex items-center rounded px-1.5 py-0.5 text-xs font-medium', cfg.bg, cfg.text)}>
      {cfg.label}
    </span>
  );
}

export function VentureBadge({ status }: { status: VentureStatus }) {
  const cfg = ventureStatusConfig[status];
  return (
    <span className={cn('inline-flex items-center rounded px-1.5 py-0.5 text-xs font-medium', cfg.bg, cfg.text)}>
      {status}
    </span>
  );
}

export function ReminderBadge({ status }: { status: ReminderStatus }) {
  const cfg = reminderStatusConfig[status];
  return (
    <span className={cn('inline-flex items-center rounded px-1.5 py-0.5 text-xs font-medium', cfg.bg, cfg.text)}>
      {status}
    </span>
  );
}
