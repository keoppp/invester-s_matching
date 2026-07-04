import { NextRequest, NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { createClient } from '@/lib/supabase/server';
import { z } from 'zod';

const schema = z.union([
  z.object({ status: z.literal('照合済み') }),
  z.object({ status: z.literal('キャンセル') }),
  z.object({ reminder_status: z.enum(['送信済', '返信あり', '未返信']) }),
]);

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: '認証が必要です' }, { status: 401 });

  const { id } = await params;
  const body = await request.json().catch(() => ({}));
  const parsed = schema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: '入力が不正です' }, { status: 400 });

  const admin = createAdminClient();
  const now = new Date().toISOString();
  let update: Record<string, unknown> = { ...parsed.data };

  if ('status' in parsed.data && parsed.data.status === 'キャンセル') {
    update = { status: 'キャンセル', venture_id: null, contact_name: null };
  }
  if ('reminder_status' in parsed.data) {
    if (parsed.data.reminder_status === '送信済') update.reminder_sent_at = now;
    if (parsed.data.reminder_status === '返信あり') update.replied_at = now;
  }

  const { error } = await admin.from('slots').update(update).eq('id', id);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  return NextResponse.json({ ok: true });
}
