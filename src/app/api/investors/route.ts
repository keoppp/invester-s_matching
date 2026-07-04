import { NextRequest, NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { createClient } from '@/lib/supabase/server';
import { z } from 'zod';

const schema = z.object({
  name: z.string().min(1, '氏名は必須です'),
  org: z.string().optional(),
  role: z.string().optional(),
  email: z.string().email().or(z.literal('')).optional(),
  phone: z.string().optional(),
  bio: z.string().optional(),
  tags: z.string().optional(),
  mode_default: z.enum(['対面', 'オンライン', 'どちらでも']).default('どちらでも'),
  online_note: z.string().optional(),
  color: z.string().regex(/^#[0-9a-fA-F]{6}$/).default('#2d5b8a'),
});

export async function POST(request: NextRequest) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: '認証が必要です' }, { status: 401 });

  const parsed = schema.safeParse(await request.json().catch(() => ({})));
  if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });

  const d = parsed.data;
  const admin = createAdminClient();

  const { data: investor, error } = await admin
    .from('investors')
    .insert({
      name: d.name,
      org: d.org || null,
      role: d.role || null,
      email: d.email || null,
      phone: d.phone || null,
      bio: d.bio || null,
      tags: d.tags ? d.tags.split(/[,、\s]+/).filter(Boolean) : [],
      mode_default: d.mode_default,
      online_note: d.online_note || null,
      color: d.color,
    })
    .select('id')
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ id: investor.id });
}
