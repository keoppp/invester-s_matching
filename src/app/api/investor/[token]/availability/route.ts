import { NextRequest, NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { getInvestorByToken } from '@/lib/investor-token';
import { generateSlots } from '@/lib/utils';
import { format, addDays, startOfMonth, endOfMonth, parseISO, getDaysInMonth } from 'date-fns';
import { z } from 'zod';

// ── GET: list sessions for a month ─────────────────────────────────────────

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ token: string }> }
) {
  const { token } = await params;
  const investor = await getInvestorByToken(token);
  if (!investor) return NextResponse.json({ error: '無効なトークンです' }, { status: 404 });

  const month = request.nextUrl.searchParams.get('month') ?? format(new Date(), 'yyyy-MM');
  const monthStart = format(startOfMonth(parseISO(month + '-01')), 'yyyy-MM-dd');
  const monthEnd   = format(endOfMonth(parseISO(month + '-01')), 'yyyy-MM-dd');

  const admin = createAdminClient();
  const { data: sessions, error } = await admin
    .from('sessions')
    .select('id, date, start_time, end_time, is_online, venue, slot_minutes, slots(id, status, venture_id)')
    .eq('investor_id', investor.id)
    .gte('date', monthStart)
    .lte('date', monthEnd)
    .order('date')
    .order('start_time');

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json(sessions ?? []);
}

// ── POST: add / delete / copy operations ──────────────────────────────────

const addSchema = z.object({
  type:       z.literal('add'),
  date:       z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  start_time: z.string().regex(/^\d{2}:\d{2}$/),
  end_time:   z.string().regex(/^\d{2}:\d{2}$/),
  is_online:  z.boolean().optional(),
});

const deleteSchema = z.object({
  type:       z.literal('delete'),
  session_id: z.string().uuid(),
});

const copyDaySchema = z.object({
  type:       z.literal('copy_day'),
  session_id: z.string().uuid(),
  to_date:    z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
});

const copyMonthSchema = z.object({
  type:       z.literal('copy_month'),
  from_month: z.string().regex(/^\d{4}-\d{2}$/),
  to_month:   z.string().regex(/^\d{4}-\d{2}$/),
});

const bulkWeekdaySchema = z.object({
  type:       z.literal('bulk_weekday'),
  weekday:    z.number().int().min(0).max(6),  // 0=Sun, 1=Mon, …
  start_time: z.string().regex(/^\d{2}:\d{2}$/),
  end_time:   z.string().regex(/^\d{2}:\d{2}$/),
  month:      z.string().regex(/^\d{4}-\d{2}$/),
  is_online:  z.boolean().optional(),
});

const bodySchema = z.discriminatedUnion('type', [
  addSchema, deleteSchema, copyDaySchema, copyMonthSchema, bulkWeekdaySchema,
]);

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ token: string }> }
) {
  const { token } = await params;
  const investor = await getInvestorByToken(token);
  if (!investor) return NextResponse.json({ error: '無効なトークンです' }, { status: 404 });

  const parsed = bodySchema.safeParse(await request.json().catch(() => ({})));
  if (!parsed.success) return NextResponse.json({ error: '入力が不正です', detail: parsed.error.flatten() }, { status: 400 });

  const admin = createAdminClient();
  const body  = parsed.data;

  // ── add ──────────────────────────────────────────────────────────────────
  if (body.type === 'add') {
    if (body.start_time >= body.end_time) {
      return NextResponse.json({ error: '終了時刻は開始時刻より後にしてください' }, { status: 400 });
    }
    const created = await createSession(admin, investor, body.date, body.start_time, body.end_time, body.is_online);
    if (!created) return NextResponse.json({ error: 'セッション作成に失敗しました' }, { status: 500 });
    return NextResponse.json(created);
  }

  // ── delete ───────────────────────────────────────────────────────────────
  if (body.type === 'delete') {
    // Verify ownership
    const { data: sess } = await admin
      .from('sessions')
      .select('id, slots(id, status)')
      .eq('id', body.session_id)
      .eq('investor_id', investor.id)
      .single();
    if (!sess) return NextResponse.json({ error: '見つかりません' }, { status: 404 });

    const hasBooking = (sess.slots as any[]).some((s: any) =>
      ['仮予約', '確定', '照合済み'].includes(s.status)
    );
    if (hasBooking) return NextResponse.json({ error: '予約済みの枠があるため削除できません' }, { status: 409 });

    await admin.from('sessions').delete().eq('id', body.session_id);
    return NextResponse.json({ ok: true });
  }

  // ── copy_day ─────────────────────────────────────────────────────────────
  if (body.type === 'copy_day') {
    const { data: src } = await admin
      .from('sessions')
      .select('start_time, end_time, is_online')
      .eq('id', body.session_id)
      .eq('investor_id', investor.id)
      .single();
    if (!src) return NextResponse.json({ error: '元のセッションが見つかりません' }, { status: 404 });

    const created = await createSession(admin, investor, body.to_date, src.start_time, src.end_time, src.is_online);
    if (!created) return NextResponse.json({ error: 'コピーに失敗しました' }, { status: 500 });
    return NextResponse.json(created);
  }

  // ── copy_month ───────────────────────────────────────────────────────────
  if (body.type === 'copy_month') {
    const fromStart = format(startOfMonth(parseISO(body.from_month + '-01')), 'yyyy-MM-dd');
    const fromEnd   = format(endOfMonth(parseISO(body.from_month + '-01')), 'yyyy-MM-dd');
    const { data: sources } = await admin
      .from('sessions')
      .select('date, start_time, end_time, is_online')
      .eq('investor_id', investor.id)
      .gte('date', fromStart)
      .lte('date', fromEnd);

    if (!sources?.length) return NextResponse.json({ count: 0 });

    const toYear  = parseInt(body.to_month.slice(0, 4));
    const toMonth = parseInt(body.to_month.slice(5, 7)) - 1;
    const daysInTo = getDaysInMonth(new Date(toYear, toMonth));

    let count = 0;
    for (const src of sources) {
      const dayNum = parseInt(src.date.slice(8, 10));
      if (dayNum > daysInTo) continue;
      const toDate = `${body.to_month}-${String(dayNum).padStart(2, '0')}`;
      const created = await createSession(admin, investor, toDate, src.start_time, src.end_time, src.is_online);
      if (created) count++;
    }
    return NextResponse.json({ count });
  }

  // ── bulk_weekday ──────────────────────────────────────────────────────────
  if (body.type === 'bulk_weekday') {
    if (body.start_time >= body.end_time) {
      return NextResponse.json({ error: '終了時刻は開始時刻より後にしてください' }, { status: 400 });
    }
    const monthStart = parseISO(body.month + '-01');
    const daysCount  = getDaysInMonth(monthStart);
    let count = 0;
    for (let d = 0; d < daysCount; d++) {
      const day = addDays(monthStart, d);
      if (day.getDay() !== body.weekday) continue;
      const dateStr = format(day, 'yyyy-MM-dd');
      const created = await createSession(admin, investor, dateStr, body.start_time, body.end_time, body.is_online);
      if (created) count++;
    }
    return NextResponse.json({ count });
  }

  return NextResponse.json({ error: '不明なアクション' }, { status: 400 });
}

// ── Shared helper ──────────────────────────────────────────────────────────

async function createSession(
  admin: ReturnType<typeof createAdminClient>,
  investor: { id: string; slot_minutes: number; mode_default: string },
  date: string,
  startTime: string,
  endTime: string,
  isOnline?: boolean,
) {
  const online = isOnline ?? investor.mode_default === 'オンライン';
  const { data: sess, error } = await admin
    .from('sessions')
    .insert({
      investor_id:  investor.id,
      date,
      start_time:   startTime + ':00',
      end_time:     endTime   + ':00',
      slot_minutes: investor.slot_minutes,
      is_online:    online,
    })
    .select('id, date, start_time, end_time, is_online, slot_minutes')
    .single();

  if (error || !sess) { console.error('createSession error:', error); return null; }

  // Auto-generate slots from the time range
  const slots = generateSlots(sess.id, sess.start_time, sess.end_time, investor.slot_minutes);
  if (slots.length > 0) {
    await admin.from('slots').insert(slots);
  }

  return sess;
}
