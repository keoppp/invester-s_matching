import { NextRequest, NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { createClient } from '@/lib/supabase/server';
import { z } from 'zod';

const schema = z.object({
  action: z.enum(['approve', 'decline', 'restore']),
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

  const admin = createAdminClient();

  // 提案を取得
  const { data: proposal, error: pErr } = await admin
    .from('proposals')
    .select('id, venture_id, slot_id, status')
    .eq('id', id)
    .single();
  if (pErr || !proposal) return NextResponse.json({ error: '提案が見つかりません' }, { status: 404 });

  if (parsed.data.action === 'approve') {
    // 提案を承認
    await admin.from('proposals').update({ status: '承認' }).eq('id', id);
    // 枠を確定
    if (proposal.slot_id) {
      await admin.from('slots').update({ status: '確定' }).eq('id', proposal.slot_id);
    }
    // 企業ステータスをマッチング済みへ
    await admin.from('ventures').update({ status: 'マッチング済み' }).eq('id', proposal.venture_id);
    // この企業の他の「提案中」提案を見送りに（残枠を解放）
    const { data: others } = await admin
      .from('proposals')
      .select('id, slot_id')
      .eq('venture_id', proposal.venture_id)
      .eq('status', '提案中')
      .neq('id', id);
    for (const other of others ?? []) {
      await admin.from('proposals').update({ status: '見送り' }).eq('id', other.id);
      if (other.slot_id) {
        await admin.from('slots').update({
          status: '空き',
          venture_id: null,
          contact_name: null,
        }).eq('id', other.slot_id);
      }
    }
  } else if (parsed.data.action === 'decline') {
    // 提案を見送り → 仮予約枠を空きに戻す
    await admin.from('proposals').update({ status: '見送り' }).eq('id', id);
    if (proposal.slot_id) {
      await admin.from('slots').update({
        status: '空き',
        venture_id: null,
        contact_name: null,
      }).eq('id', proposal.slot_id);
    }
  } else {
    // restore — 見送り提案を提案中に戻し、企業を提案待ちに戻す
    await admin.from('proposals').update({ status: '提案中' }).eq('id', id);
    if (proposal.slot_id) {
      // 枠が既に他で使われていなければ仮予約に戻す
      const { data: slotNow } = await admin
        .from('slots').select('status').eq('id', proposal.slot_id).single();
      if (slotNow?.status === '空き') {
        const { data: v } = await admin
          .from('ventures').select('contact_name').eq('id', proposal.venture_id).single();
        await admin.from('slots').update({
          status: '仮予約',
          venture_id: proposal.venture_id,
          contact_name: v?.contact_name ?? null,
        }).eq('id', proposal.slot_id);
      }
    }
    // 企業ステータスを提案待ちに戻す（マッチング済みでなければ）
    const { data: v } = await admin
      .from('ventures').select('status').eq('id', proposal.venture_id).single();
    if (v && v.status !== 'マッチング済み') {
      await admin.from('ventures').update({ status: '提案待ち' }).eq('id', proposal.venture_id);
    }
  }

  return NextResponse.json({ ok: true });
}
