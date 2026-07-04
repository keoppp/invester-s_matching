export type InvestorMode = '対面' | 'オンライン' | 'どちらでも';
export type SlotStatus = '空き' | '仮予約' | '確定' | '照合済み' | 'キャンセル';
export type ReminderStatus = '未送信' | '送信済' | '返信あり' | '未返信';
export type VentureStatus = '未対応' | '提案待ち' | 'マッチング済み' | '見送り';
export type ProposalStatus = '提案中' | '承認' | '見送り';
export type MeetingStatus = '確定' | '照合済み' | 'キャンセル' | '完了';

export interface Investor {
  id: string;
  name: string;
  org: string | null;
  role: string | null;
  email: string | null;
  phone: string | null;
  bio: string | null;
  tags: string[];
  mode_default: InvestorMode;
  online_note: string | null;
  color: string;
  is_active: boolean;
  created_at: string;
}

export interface Session {
  id: string;
  investor_id: string;
  date: string;
  start_time: string;
  end_time: string;
  venue: string | null;
  is_online: boolean;
  slot_minutes: 30 | 45 | 60 | 90;
  zoom_url: string | null;
  created_at: string;
  investor?: Investor;
  slots?: Slot[];
}

export interface Slot {
  id: string;
  session_id: string;
  start_time: string;
  end_time: string;
  status: SlotStatus;
  venture_id: string | null;
  contact_name: string | null;
  reminder_status: ReminderStatus;
  reminder_sent_at: string | null;
  replied_at: string | null;
  online_url: string | null;
  created_at: string;
  venture?: Venture;
  session?: Session;
}

export interface VentureDocs {
  hp: string | null;
  pres: string | null;
  sheet: string | null;
}

export interface VentureAvailability {
  timing: string | null;
  mode: InvestorMode;
  days: number[];
  note: string | null;
}

export interface RevenueRecord {
  year: number;
  type: '実績' | '予測';
  revenue: number | null;
  operating_profit: number | null;
  ordinary_profit: number | null;
}

export interface Venture {
  id: string;
  name: string;
  contact_name: string;
  email: string;
  phone: string | null;
  hp: string | null;
  biz_summary: string | null;
  founded: string | null;
  capital: number | null;
  employees: number | null;
  revenue_latest: number | null;
  revenue_history: RevenueRecord[];
  docs: VentureDocs;
  pres_file_url: string | null;
  sheet_file_url: string | null;
  availability: VentureAvailability;
  status: VentureStatus;
  candidate_investor_ids: string[];
  source: '申込' | '手動';
  ref_no: string | null;
  created_at: string;
}

export interface Proposal {
  id: string;
  venture_id: string;
  investor_id: string | null;
  session_id: string | null;
  slot_id: string | null;
  has_conflict: boolean;
  reason: string | null;
  score: number;
  no_slot: boolean;
  status: ProposalStatus;
  generated_for_date: string;
  generated_at: string;
  venture?: Venture;
  investor?: Investor;
  slot?: Slot;
  session?: Session;
}

export interface OwnEvent {
  id: string;
  date: string;
  start_time: string | null;
  end_time: string | null;
  label: string;
  source: '手動' | 'google';
  external_id: string | null;
  busy: boolean;
  is_all_day: boolean;
  created_at: string;
}

export interface Meeting {
  id: string;
  slot_id: string | null;
  venture_id: string;
  investor_id: string;
  scheduled_at: string | null;
  status: MeetingStatus;
  online_url: string | null;
  notes: string | null;
  created_at: string;
  venture?: Venture;
  investor?: Investor;
}

export interface AuditLog {
  id: string;
  actor: string;
  action: string;
  target: string | null;
  detail: Record<string, unknown>;
  created_at: string;
}

// API response helpers
export interface ApiResponse<T> {
  data: T | null;
  error: string | null;
}

export interface PaginatedResponse<T> {
  data: T[];
  total: number;
  page: number;
  pageSize: number;
}

// Zod schemas for forms
export const DAY_LABELS = ['日', '月', '火', '水', '木', '金', '土'] as const;
export const SLOT_MINUTES_OPTIONS = [30, 45, 60, 90] as const;
export const STATUS_COLORS: Record<SlotStatus, string> = {
  '空き': '#9ca3af',
  '仮予約': '#2d5b8a',
  '確定': '#c2342e',
  '照合済み': '#2e7d5b',
  'キャンセル': '#6b7280',
};
export const VENTURE_STATUS_COLORS: Record<VentureStatus, string> = {
  '未対応': '#9ca3af',
  '提案待ち': '#b07d22',
  'マッチング済み': '#2e7d5b',
  '見送り': '#6b7280',
};
