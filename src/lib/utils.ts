import { type ClassValue, clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { format, parseISO, addMinutes, isWithinInterval, parse } from 'date-fns';
import { ja } from 'date-fns/locale';
import type { Session, Slot } from './types';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatDate(date: string | Date, fmt = 'yyyy年M月d日(EEE)') {
  const d = typeof date === 'string' ? parseISO(date) : date;
  return format(d, fmt, { locale: ja });
}

export function formatTime(time: string) {
  return time.slice(0, 5);
}

export function generateSlots(
  sessionId: string,
  startTime: string,
  endTime: string,
  slotMinutes: number
): Omit<Slot, 'id' | 'created_at' | 'venture_id' | 'contact_name' | 'reminder_status' | 'reminder_sent_at' | 'replied_at' | 'online_url'>[] {
  const slots = [];
  const baseDate = '2000-01-01';
  let current = parse(`${baseDate} ${startTime}`, 'yyyy-MM-dd HH:mm:ss', new Date());
  const end = parse(`${baseDate} ${endTime}`, 'yyyy-MM-dd HH:mm:ss', new Date());

  while (current < end) {
    const slotEnd = addMinutes(current, slotMinutes);
    if (slotEnd > end) break;
    slots.push({
      session_id: sessionId,
      start_time: format(current, 'HH:mm:ss'),
      end_time: format(slotEnd, 'HH:mm:ss'),
      status: '空き' as const,
    });
    current = slotEnd;
  }
  return slots;
}

export function countSlots(startTime: string, endTime: string, slotMinutes: number): number {
  const baseDate = '2000-01-01';
  const start = parse(`${baseDate} ${startTime}`, 'yyyy-MM-dd HH:mm:ss', new Date());
  const end = parse(`${baseDate} ${endTime}`, 'yyyy-MM-dd HH:mm:ss', new Date());
  const totalMinutes = (end.getTime() - start.getTime()) / 60000;
  return Math.floor(totalMinutes / slotMinutes);
}

export function checkDoubleBooking(
  slots: Slot[],
  ventureId: string,
  date: string,
  startTime: string,
  endTime: string,
  excludeSlotId?: string
): boolean {
  return slots
    .filter(s => s.venture_id === ventureId && s.id !== excludeSlotId)
    .some(s => {
      // Time overlap check
      return !(endTime <= s.start_time || startTime >= s.end_time);
    });
}

export function formatCurrency(amount: number | null | undefined): string {
  if (amount == null) return '—';
  return new Intl.NumberFormat('ja-JP', { style: 'currency', currency: 'JPY' }).format(amount);
}

export function formatNumber(n: number | null | undefined): string {
  if (n == null) return '—';
  return new Intl.NumberFormat('ja-JP').format(n);
}

const ROKUYO = ['大安', '赤口', '先勝', '友引', '先負', '仏滅'] as const;
export function getRokuyo(date: Date): string {
  const baseDate = new Date(1900, 0, 1);
  const diff = Math.floor((date.getTime() - baseDate.getTime()) / 86400000);
  return ROKUYO[((diff % 6) + 6) % 6];
}
