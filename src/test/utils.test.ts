import { describe, it, expect } from 'vitest';
import { generateSlots, countSlots, formatTime, formatCurrency, getRokuyo } from '@/lib/utils';

describe('countSlots', () => {
  it('calculates 45-minute slots correctly', () => {
    expect(countSlots('13:00:00', '15:45:00', 45)).toBe(3);
  });

  it('calculates 30-minute slots correctly', () => {
    expect(countSlots('09:00:00', '12:00:00', 30)).toBe(6);
  });

  it('does not include slots that exceed end time', () => {
    // 13:00-13:45, 13:45-14:30 fit; 14:30-15:15 would exceed 14:35
    expect(countSlots('13:00:00', '14:35:00', 45)).toBe(2);
    // Only 1 slot fits in 44 minutes
    expect(countSlots('13:00:00', '13:44:00', 45)).toBe(0);
  });

  it('returns 0 for same start and end time', () => {
    expect(countSlots('13:00:00', '13:00:00', 45)).toBe(0);
  });
});

describe('generateSlots', () => {
  it('generates correct number of slots', () => {
    const slots = generateSlots('session-1', '13:00:00', '15:45:00', 45);
    expect(slots).toHaveLength(3);
  });

  it('first slot starts at start_time', () => {
    const slots = generateSlots('session-1', '13:00:00', '15:45:00', 45);
    expect(slots[0].start_time).toBe('13:00:00');
    expect(slots[0].end_time).toBe('13:45:00');
  });

  it('slots are contiguous', () => {
    const slots = generateSlots('session-1', '09:00:00', '11:00:00', 60);
    expect(slots[0].end_time).toBe(slots[1].start_time);
  });

  it('all slots have status 空き', () => {
    const slots = generateSlots('session-1', '10:00:00', '12:00:00', 30);
    slots.forEach(s => expect(s.status).toBe('空き'));
  });
});

describe('formatTime', () => {
  it('strips seconds from time string', () => {
    expect(formatTime('14:30:00')).toBe('14:30');
  });
});

describe('formatCurrency', () => {
  it('formats yen amount with digit separators', () => {
    // yen symbol varies by locale (¥ or ￥) so just check the numeric part
    expect(formatCurrency(1000000)).toMatch(/1,000,000/);
  });

  it('returns dash for null', () => {
    expect(formatCurrency(null)).toBe('—');
  });
});

describe('getRokuyo', () => {
  it('returns a valid rokuyo name', () => {
    const valid = ['大安', '赤口', '先勝', '友引', '先負', '仏滅'];
    const result = getRokuyo(new Date('2025-01-01'));
    expect(valid).toContain(result);
  });
});
