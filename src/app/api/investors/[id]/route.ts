import { NextRequest, NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { createClient } from '@/lib/supabase/server';
import { z } from 'zod';

const schema = z.object({
  name: z.string().min(1).optional(),
  org: z.string().optional(),
  role: z.string().optional(),
  email: z.string().email().or(z.literal('')).optional(),
  phone: z.string().optional(),
  bio: z.string().optional(),
  tags: z.string().optional(),
  mode_default: z.enum(['対面', 'オンライン', 'どちらでも']).optional(),
  online_note: z.string().optional(),
  color: z.string().regex(/^#[0-9a-fA-F]{6}$/).optional(),
  is_active: z.boolean().optional(),
});

async function authAdmin(request: NextRequest) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  return user ? createAdminClient() : null;
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const admin = await authAdmin(request);
  if (!admin) return NextResponse.json({ error: '認証が必要です' }, { status: 401 });

  const { id } = await params;
  const parsed = schema.safeParse(await request.json().catch(() => ({})));
  if (!parsed.success) return NextResponse.json({ error: '入力が不正です' }, { status: 400 });

  const d = parsed.data;
  const update: Record<string, unknown> = {};
  if (d.name !== undefined) update.name = d.name;
  if (d.org !== undefined) update.org = d.org || null;
  if (d.role !== undefined) update.role = d.role || null;
  if (d.email !== undefined) update.email = d.email || null;
  if (d.phone !== undefined) update.phone = d.phone || null;
  if (d.bio !== undefined) update.bio = d.bio || null;
  if (d.tags !== undefined) update.tags = d.tags ? d.tags.split(/[,、\s]+/).filter(Boolean) : [];
  if (d.mode_default !== undefined) update.mode_default = d.mode_default;
  if (d.online_note !== undefined) update.online_note = d.online_note || null;
  if (d.color !== undefined) update.color = d.color;
  if (d.is_active !== undefined) update.is_active = d.is_active;

  const { error } = await admin.from('investors').update(update).eq('id', id);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true });
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const admin = await authAdmin(request);
  if (!admin) return NextResponse.json({ error: '認証が必要です' }, { status: 401 });

  const { id } = await params;
  // 論理削除（非アクティブ化）
  const { error } = await admin.from('investors').update({ is_active: false }).eq('id', id);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true });
}
