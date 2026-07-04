import { NextRequest, NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { createClient } from '@/lib/supabase/server';
import { z } from 'zod';

const schema = z.object({
  venture_id: z.string().uuid(),
  slot_id:    z.string().uuid(),
});

export async function POST(request: NextRequest) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: '認証が必要です' }, { status: 401 });

  const parsed = schema.safeParse(await request.json().catch(() => ({})));
  if (!parsed.success) return NextResponse.json({ error: '入力が不正です' }, { status: 400 });

  const { venture_id, slot_id } = parsed.data;
  const admin = createAdminClient();

  // 1. Slot — must be 空き
  const { data: slot } = await admin
    .from('slots')
    .select('id, status, session_id, start_time, end_time')
    .eq('id', slot_id)
    .single();
  if (!slot) return NextResponse.json({ error: '枠が見つかりません' }, { status: 404 });
  if (slot.status !== '空き') {
    return NextResponse.json({ error: 'この枠はすでに予約済みです', code: 'SLOT_NOT_AVAILABLE' }, { status: 409 });
  }

  // 2. Session — for investor_id and date
  const { data: session } = await admin
    .from('sessions')
    .select('id, investor_id, date, is_online, venue')
    .eq('id', slot.session_id)
    .single();
  if (!session) return NextResponse.json({ error: '商談会が見つかりません' }, { status: 404 });

  // 3. Venture
  const { data: venture } = await admin
    .from('ventures')
    .select('id, contact_name, status')
    .eq('id', venture_id)
    .single();
  if (!venture) return NextResponse.json({ error: '企業が見つかりません' }, { status: 404 });

  // 4. Double-booking: same venture already booked at overlapping time on same date
  const { data: existingSlots } = await admin
    .from('slots')
    .select('id, start_time, end_time, session_id')
    .eq('venture_id', venture_id)
    .in('status', ['仮予約', '確定']);

  if (existingSlots?.length) {
    const sessionIds = [...new Set(existingSlots.map(s => s.session_id))];
    const { data: existingSessions } = await admin
      .from('sessions')
      .select('id, date')
      .in('id', sessionIds);

    const dateMap = Object.fromEntries((existingSessions ?? []).map(s => [s.id, s.date]));

    for (const es of existingSlots) {
      if (dateMap[es.session_id] === session.date) {
        if (es.start_time < slot.end_time && es.end_time > slot.start_time) {
          return NextResponse.json({
            error: 'この企業は同じ時間帯に既に別の枠が割当済みです',
            code: 'DUPLICATE_BOOKING',
          }, { status: 409 });
        }
      }
    }
  }

  // 5. Assign slot → 確定
  await admin.from('slots').update({
    status:       '確定',
    venture_id,
    contact_name: venture.contact_name,
  }).eq('id', slot_id);

  // 6. Create proposal (manual, pre-approved)
  await admin.from('proposals').insert({
    venture_id,
    investor_id:  session.investor_id,
    session_id:   session.id,
    slot_id,
    status:       '承認',
    score:        null,
    reason:       '手動割当',
    no_slot:      false,
    has_conflict: false,
  });

  // 7. Venture → マッチング済み
  await admin.from('ventures').update({ status: 'マッチング済み' }).eq('id', venture_id);

  // 8. Meeting record
  await admin.from('meetings').upsert({
    slot_id,
    venture_id,
    investor_id:   session.investor_id,
    scheduled_at:  `${session.date}T${slot.start_time}`,
    status:        '確定',
  }, { onConflict: 'slot_id' });

  // 9. Decline any pending AI proposals for this venture (release reserved slots)
  const { data: pendingProps } = await admin
    .from('proposals')
    .select('id, slot_id')
    .eq('venture_id', venture_id)
    .eq('status', '提案中');

  for (const p of pendingProps ?? []) {
    await admin.from('proposals').update({ status: '見送り' }).eq('id', p.id);
    if (p.slot_id && p.slot_id !== slot_id) {
      await admin.from('slots')
        .update({ status: '空き', venture_id: null, contact_name: null })
        .eq('id', p.slot_id);
    }
  }

  return NextResponse.json({ ok: true });
}
