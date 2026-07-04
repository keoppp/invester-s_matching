import { NextRequest, NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { createClient } from '@/lib/supabase/server';
import { z } from 'zod';

const schema = z.object({
  name: z.string().min(1),
  contact_name: z.string().min(1),
  email: z.string().email(),
  phone: z.string().optional(),
  hp: z.string().url().or(z.literal('')).optional(),
  biz_summary: z.string().optional(),
  founded: z.string().optional(),
  capital: z.string().optional(),
  employees: z.string().optional(),
  revenue_latest: z.string().optional(),
  timing: z.string().optional(),
  mode: z.enum(['対面', 'オンライン', 'どちらでも']).default('どちらでも'),
  note: z.string().optional(),
  status: z.enum(['未対応', '提案待ち', 'マッチング済み', '見送り']).default('未対応'),
});

export async function POST(request: NextRequest) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: '認証が必要です' }, { status: 401 });

  const parsed = schema.safeParse(await request.json().catch(() => ({})));
  if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });

  const d = parsed.data;
  const admin = createAdminClient();

  const { data: venture, error } = await admin
    .from('ventures')
    .insert({
      name: d.name,
      contact_name: d.contact_name,
      email: d.email,
      phone: d.phone || null,
      hp: d.hp || null,
      biz_summary: d.biz_summary || null,
      founded: d.founded || null,
      capital: d.capital ? parseInt(d.capital) * 10000 : null,
      employees: d.employees ? parseInt(d.employees) : null,
      revenue_latest: d.revenue_latest ? parseInt(d.revenue_latest) * 10000 : null,
      docs: { hp: d.hp || null, pres: null, sheet: null },
      availability: { timing: d.timing || null, mode: d.mode, days: [], note: d.note || null },
      status: d.status,
      source: '手動',
    })
    .select('id, ref_no')
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ id: venture.id, ref_no: venture.ref_no });
}
