import { NextRequest, NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { createClient } from '@/lib/supabase/server';
import { z } from 'zod';

const schema = z.object({ slot_id: z.string().uuid() });

export async function POST(request: NextRequest) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: '認証が必要です' }, { status: 401 });

  const parsed = schema.safeParse(await request.json().catch(() => ({})));
  if (!parsed.success) return NextResponse.json({ error: '入力が不正です' }, { status: 400 });

  const admin = createAdminClient();
  const { slot_id } = parsed.data;

  // スロットと関連情報を取得
  const { data: slot, error: slotErr } = await admin
    .from('slots')
    .select(`
      id, start_time, end_time, online_url,
      ventures(name, contact_name, email),
      sessions(date, venue, is_online, zoom_url, investors(name, org))
    `)
    .eq('id', slot_id)
    .single();

  if (slotErr || !slot) return NextResponse.json({ error: '枠が見つかりません' }, { status: 404 });

  const v = slot.ventures as any;
  const s = slot.sessions as any;
  const inv = s?.investors as any;

  // リマインドメールテンプレート（Phase 2 でSMTP/LINE送信に差し替え）
  const template = `
===== 面談リマインド =====
宛先: ${v?.contact_name} 様（${v?.name}）<${v?.email}>
件名: 【面談のご確認】${s?.date} ${slot.start_time?.slice(0, 5)}〜${slot.end_time?.slice(0, 5)}

${v?.contact_name} 様

いつもお世話になっております。日本ベンチャー支援協会です。

下記の面談日程について確認のご連絡を差し上げます。

■ 面談日時
  日付: ${s?.date}
  時間: ${slot.start_time?.slice(0, 5)} 〜 ${slot.end_time?.slice(0, 5)}

■ お相手の投資家
  ${inv?.name}${inv?.org ? `（${inv.org}）` : ''}

■ 開催方法
  ${s?.is_online
    ? `オンライン\n  URL: ${slot.online_url ?? s?.zoom_url ?? '（追ってご連絡します）'}`
    : `対面\n  会場: ${s?.venue ?? '（追ってご連絡します）'}`
  }

当日のご参加をよろしくお願いいたします。
ご不明な点がございましたら、このメールにご返信ください。

日本ベンチャー支援協会 事務局
=========================`.trim();

  console.log('[Reminder]', template);

  // ステータス更新
  const { error: updateErr } = await admin
    .from('slots')
    .update({ reminder_status: '送信済', reminder_sent_at: new Date().toISOString() })
    .eq('id', slot_id);

  if (updateErr) return NextResponse.json({ error: updateErr.message }, { status: 500 });

  return NextResponse.json({ ok: true, template });
}
