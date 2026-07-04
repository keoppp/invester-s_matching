import { NextRequest, NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { getInvestorByToken } from '@/lib/investor-token';
import { z } from 'zod';

const patchSchema = z.object({
  name:         z.string().min(1).optional(),
  org:          z.string().optional(),
  role:         z.string().optional(),
  email:        z.string().email().or(z.literal('')).optional(),
  phone:        z.string().optional(),
  bio:          z.string().optional(),
  tags:         z.array(z.string()).optional(),
  mode_default: z.enum(['対面', 'オンライン', 'どちらでも']).optional(),
  company_url:  z.string().url().or(z.literal('')).optional(),
});

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ token: string }> }
) {
  const { token } = await params;
  const investor = await getInvestorByToken(token);
  if (!investor) return NextResponse.json({ error: '無効なトークンです' }, { status: 404 });
  return NextResponse.json(investor);
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ token: string }> }
) {
  const { token } = await params;
  const investor = await getInvestorByToken(token);
  if (!investor) return NextResponse.json({ error: '無効なトークンです' }, { status: 404 });

  const parsed = patchSchema.safeParse(await request.json().catch(() => ({})));
  if (!parsed.success) return NextResponse.json({ error: '入力が不正です' }, { status: 400 });

  const d = parsed.data;
  const update: Record<string, unknown> = {};
  if (d.name !== undefined)         update.name         = d.name;
  if (d.org !== undefined)          update.org          = d.org || null;
  if (d.role !== undefined)         update.role         = d.role || null;
  if (d.email !== undefined)        update.email        = d.email || null;
  if (d.phone !== undefined)        update.phone        = d.phone || null;
  if (d.bio !== undefined)          update.bio          = d.bio || null;
  if (d.tags !== undefined)         update.tags         = d.tags;
  if (d.mode_default !== undefined) update.mode_default = d.mode_default;
  if (d.company_url !== undefined)  update.company_url  = d.company_url || null;

  const admin = createAdminClient();
  const { error } = await admin.from('investors').update(update).eq('id', investor.id);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true });
}
