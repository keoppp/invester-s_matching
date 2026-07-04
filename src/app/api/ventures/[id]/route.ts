import { NextRequest, NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { createClient } from '@/lib/supabase/server';
import { z } from 'zod';

const schema = z.object({
  name: z.string().min(1).optional(),
  contact_name: z.string().min(1).optional(),
  email: z.string().email().optional(),
  phone: z.string().optional(),
  hp: z.string().url().or(z.literal('')).optional(),
  biz_summary: z.string().optional(),
  founded: z.string().optional(),
  capital: z.string().optional(),
  employees: z.string().optional(),
  revenue_latest: z.string().optional(),
  timing: z.string().optional(),
  mode: z.enum(['対面', 'オンライン', 'どちらでも']).optional(),
  note: z.string().optional(),
  status: z.enum(['未対応', '提案待ち', 'マッチング済み', '見送り']).optional(),
  candidate_investor_ids: z.array(z.string().uuid()).optional(),
});

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: '認証が必要です' }, { status: 401 });

  const { id } = await params;
  const parsed = schema.safeParse(await request.json().catch(() => ({})));
  if (!parsed.success) return NextResponse.json({ error: '入力が不正です' }, { status: 400 });

  const d = parsed.data;
  const admin = createAdminClient();
  const update: Record<string, unknown> = {};

  if (d.name !== undefined) update.name = d.name;
  if (d.contact_name !== undefined) update.contact_name = d.contact_name;
  if (d.email !== undefined) update.email = d.email;
  if (d.phone !== undefined) update.phone = d.phone || null;
  if (d.hp !== undefined) { update.hp = d.hp || null; update.docs = undefined; } // docs.hp will be synced below
  if (d.biz_summary !== undefined) update.biz_summary = d.biz_summary || null;
  if (d.founded !== undefined) update.founded = d.founded || null;
  if (d.capital !== undefined) update.capital = d.capital ? parseInt(d.capital) * 10000 : null;
  if (d.employees !== undefined) update.employees = d.employees ? parseInt(d.employees) : null;
  if (d.revenue_latest !== undefined) update.revenue_latest = d.revenue_latest ? parseInt(d.revenue_latest) * 10000 : null;
  if (d.status !== undefined) update.status = d.status;
  if (d.candidate_investor_ids !== undefined) update.candidate_investor_ids = d.candidate_investor_ids;

  // availability の部分更新
  if (d.timing !== undefined || d.mode !== undefined || d.note !== undefined) {
    const { data: current } = await admin.from('ventures').select('availability').eq('id', id).single();
    const prev = current?.availability ?? {};
    update.availability = {
      ...prev,
      ...(d.timing !== undefined ? { timing: d.timing || null } : {}),
      ...(d.mode !== undefined ? { mode: d.mode } : {}),
      ...(d.note !== undefined ? { note: d.note || null } : {}),
    };
  }

  // docs.hp を hp と同期
  if (d.hp !== undefined) {
    const { data: current } = await admin.from('ventures').select('docs').eq('id', id).single();
    update.docs = { ...(current?.docs ?? {}), hp: d.hp || null };
  }

  const { error } = await admin.from('ventures').update(update).eq('id', id);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true });
}
