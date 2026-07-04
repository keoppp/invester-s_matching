import { NextRequest, NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { createClient } from '@/lib/supabase/server';
import { z } from 'zod';

const schema = z.object({ slot_id: z.string().uuid() });

export async function POST(request: NextRequest) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: '認証が必要です' }, { status: 401 });

  const parsed = schema.safeParse(await request.json().catch(() => ({})));
  if (!parsed.success) return NextResponse.json({ error: '入力が不正です' }, { status: 400 });

  const { slot_id } = parsed.data;
  const admin = createAdminClient();

  // Fetch slot + session + venture + investor for webhook payload
  const { data: slot } = await admin
    .from('slots')
    .select('id, start_time, end_time, venture_id, session_id, notified_at')
    .eq('id', slot_id)
    .single();
  if (!slot) return NextResponse.json({ error: '枠が見つかりません' }, { status: 404 });

  const { data: session } = await admin
    .from('sessions')
    .select('id, date, is_online, venue, zoom_url, investor_id')
    .eq('id', slot.session_id)
    .single();
  if (!session) return NextResponse.json({ error: '商談会が見つかりません' }, { status: 404 });

  const { data: venture } = slot.venture_id
    ? await admin.from('ventures').select('name, contact_name, email').eq('id', slot.venture_id).single()
    : { data: null };

  const { data: investor } = session.investor_id
    ? await admin.from('investors').select('name, org, email').eq('id', session.investor_id).single()
    : { data: null };

  const now = new Date().toISOString();

  // Call n8n webhook if configured
  const webhookUrl = process.env.N8N_WEBHOOK_CONFIRM;
  let webhookOk = false;
  if (webhookUrl) {
    try {
      const payload = {
        slot_id,
        session_date:  session.date,
        start_time:    slot.start_time,
        end_time:      slot.end_time,
        is_online:     session.is_online,
        zoom_url:      session.zoom_url ?? null,
        venue:         session.venue ?? null,
        investor: {
          name:  investor?.name  ?? null,
          org:   investor?.org   ?? null,
          email: investor?.email ?? null,
        },
        venture: {
          name:         venture?.name         ?? null,
          contact_name: venture?.contact_name ?? null,
          email:        venture?.email        ?? null,
        },
      };
      const res = await fetch(webhookUrl, {
        method:  'POST',
        headers: { 'Content-Type': 'application/json' },
        body:    JSON.stringify(payload),
      });
      webhookOk = res.ok;
    } catch (e) {
      console.error('[notify-slot] webhook error:', e);
    }
  }

  // Record notification timestamp regardless of webhook status
  await admin.from('slots').update({ notified_at: now }).eq('id', slot_id);

  return NextResponse.json({
    ok:          true,
    notified_at: now,
    webhook_sent: webhookUrl ? webhookOk : null,
  });
}
