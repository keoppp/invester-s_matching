import { NextRequest, NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/admin';

export async function GET(request: NextRequest) {
  const ref = request.nextUrl.searchParams.get('ref')?.trim().toUpperCase();
  const email = request.nextUrl.searchParams.get('email')?.trim().toLowerCase();

  if (!ref || !email) {
    return NextResponse.json({ error: '受付番号とメールアドレスを入力してください' }, { status: 400 });
  }

  const admin = createAdminClient();

  // 受付番号＋メールで照合
  const { data: venture, error } = await admin
    .from('ventures')
    .select('id, name, ref_no, status, created_at, docs, hp, pres_file_url, sheet_file_url')
    .eq('ref_no', ref)
    .ilike('email', email)
    .single();

  if (error || !venture) {
    return NextResponse.json({ error: '受付番号またはメールアドレスが一致しません' }, { status: 404 });
  }

  // 面談枠を取得（仮予約・確定・照合済み）
  const { data: slots } = await admin
    .from('slots')
    .select(`
      id, start_time, end_time, status, online_url,
      sessions(date, venue, is_online, zoom_url,
        investors(name, org, role, bio)
      )
    `)
    .eq('venture_id', venture.id)
    .in('status', ['仮予約', '確定', '照合済み'])
    .order('sessions(date)', { ascending: true });

  const docs = venture.docs as any ?? {};
  return NextResponse.json({
    name: venture.name,
    ref_no: venture.ref_no,
    status: venture.status,
    created_at: venture.created_at,
    docs: {
      hp: !!(venture.hp || docs.hp),
      pres: !!(venture.pres_file_url || docs.pres),
      sheet: !!(venture.sheet_file_url || docs.sheet),
    },
    meetings: (slots ?? []).map((s: any) => ({
      slot_id: s.id,
      status: s.status,
      date: s.sessions?.date,
      start_time: s.start_time,
      end_time: s.end_time,
      is_online: s.sessions?.is_online,
      venue: s.sessions?.venue,
      zoom_url: s.online_url ?? s.sessions?.zoom_url,
      investor: {
        name: s.sessions?.investors?.name,
        org: s.sessions?.investors?.org,
        role: s.sessions?.investors?.role,
        bio: s.sessions?.investors?.bio,
      },
    })),
  });
}
