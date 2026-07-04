import { NextRequest, NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { z } from 'zod';

const schema = z.object({
  name: z.string().min(1),
  contact_name: z.string().min(1),
  email: z.string().email(),
  phone: z.string().optional(),
  founded: z.string().optional(),
  capital: z.string().optional(),
  employees: z.string().optional(),
  biz_summary: z.string().min(1),
  revenue_latest: z.string().optional(),
  hp: z.string().url().or(z.literal('')).optional(),
  timing: z.string().min(1),
  mode: z.enum(['対面', 'オンライン', 'どちらでも']),
  days: z.array(z.number()).optional(),
  note: z.string().optional(),
  presUrl: z.string().optional(),
  sheetUrl: z.string().optional(),
});

export async function POST(request: NextRequest) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'リクエスト形式が不正です' }, { status: 400 });
  }

  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: '入力内容が不正です', details: parsed.error.flatten() }, { status: 400 });
  }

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
      biz_summary: d.biz_summary,
      founded: d.founded || null,
      capital: d.capital ? parseInt(d.capital) * 10000 : null,
      employees: d.employees ? parseInt(d.employees) : null,
      revenue_latest: d.revenue_latest ? parseInt(d.revenue_latest) * 10000 : null,
      pres_file_url: d.presUrl || null,
      sheet_file_url: d.sheetUrl || null,
      docs: {
        hp: d.hp || null,
        pres: d.presUrl || null,
        sheet: d.sheetUrl || null,
      },
      availability: {
        timing: d.timing,
        mode: d.mode,
        days: d.days ?? [],
        note: d.note || null,
      },
      status: '未対応',
      source: '申込',
    })
    .select('ref_no')
    .single();

  if (error) {
    console.error('ventures insert error:', error);
    return NextResponse.json({ error: '登録に失敗しました', detail: error.message, code: error.code }, { status: 500 });
  }

  return NextResponse.json({ ref_no: venture.ref_no });
}
