import { NextRequest, NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { getInvestorByToken } from '@/lib/investor-token';

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ token: string }> }
) {
  const { token } = await params;
  const investor = await getInvestorByToken(token);
  if (!investor) return NextResponse.json({ error: '無効なトークンです' }, { status: 404 });

  const admin = createAdminClient();

  // Confirmed slots for this investor
  const { data, error } = await admin
    .from('slots')
    .select(`
      id, start_time, end_time, status, contact_name,
      sessions!inner(id, date, is_online, venue, zoom_url, investor_id),
      ventures(id, name, contact_name, hp)
    `)
    .eq('sessions.investor_id', investor.id)
    .in('status', ['確定', '照合済み'])
    .order('sessions(date)', { ascending: true })
    .order('start_time');

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json(data ?? []);
}
