import { NextRequest, NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { createClient } from '@/lib/supabase/server';

const WEIGHTS = { tagMatchPerTag: 15, tagMatchMax: 45, modeMatch: 15 } as const;

function modeCompatible(invMode: string, venMode: string): boolean {
  if (invMode === 'どちらでも' || venMode === 'どちらでも') return true;
  return invMode === venMode;
}

function matchingTags(investorTags: string[], bizSummary: string): string[] {
  const text = bizSummary.toLowerCase();
  return (investorTags ?? []).filter(tag => tag && text.includes(tag.toLowerCase()));
}

export async function GET(request: NextRequest) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: '認証が必要です' }, { status: 401 });

  const { searchParams } = new URL(request.url);
  const date      = searchParams.get('date');
  const startTime = searchParams.get('start_time') ?? null;
  const endTime   = searchParams.get('end_time')   ?? null;
  const ventureId = searchParams.get('venture_id') ?? null;

  if (!date) return NextResponse.json({ error: 'dateは必須です' }, { status: 400 });

  const admin = createAdminClient();

  // 1. Sessions on the given date that belong to an investor
  const { data: sessions, error: sErr } = await admin
    .from('sessions')
    .select('id, investor_id, date, is_online, venue, zoom_url')
    .eq('date', date)
    .not('investor_id', 'is', null);

  if (sErr) return NextResponse.json({ error: sErr.message }, { status: 500 });
  if (!sessions?.length) return NextResponse.json([]);

  // 2. Separate query for free slots in those sessions (avoids PostgREST FK dependency)
  const sessionIds = sessions.map(s => s.id);
  const { data: slots, error: slErr } = await admin
    .from('slots')
    .select('id, session_id, start_time, end_time, status')
    .in('session_id', sessionIds)
    .eq('status', '空き');

  if (slErr) return NextResponse.json({ error: slErr.message }, { status: 500 });

  // session lookup map
  const sessionMap = Object.fromEntries(sessions.map(s => [s.id, s]));

  // 3. Group free slots by investor_id, filtering by time range when provided
  type SlotEntry = {
    sessionId: string; slotId: string;
    startTime: string; endTime: string;
    isOnline: boolean; venue: string | null; zoomUrl: string | null;
  };
  const investorSlotsMap = new Map<string, SlotEntry[]>();

  for (const sl of slots ?? []) {
    // Time range filter (overlap: slot overlaps with requested window)
    if (startTime && endTime) {
      if (!(sl.start_time < endTime && sl.end_time > startTime)) continue;
    }

    const session = sessionMap[sl.session_id];
    if (!session?.investor_id) continue;

    const entry: SlotEntry = {
      sessionId: session.id,
      slotId:    sl.id,
      startTime: sl.start_time,
      endTime:   sl.end_time,
      isOnline:  session.is_online,
      venue:     session.venue,
      zoomUrl:   session.zoom_url,
    };
    const existing = investorSlotsMap.get(session.investor_id) ?? [];
    existing.push(entry);
    investorSlotsMap.set(session.investor_id, existing);
  }

  if (!investorSlotsMap.size) return NextResponse.json([]);

  // 4. Investor details
  const investorIds = [...investorSlotsMap.keys()];
  const { data: investors } = await admin
    .from('investors')
    .select('id, name, org, color, tags, mode_default')
    .in('id', investorIds)
    .eq('is_active', true);

  // 5. Optionally score against the venture
  let venture: any = null;
  if (ventureId) {
    const { data: v } = await admin
      .from('ventures')
      .select('biz_summary, availability')
      .eq('id', ventureId)
      .single();
    venture = v;
  }

  const result = (investors ?? [])
    .map(inv => {
      const invSlots = (investorSlotsMap.get(inv.id) ?? [])
        .sort((a, b) => a.startTime.localeCompare(b.startTime));

      let score: number | null = null;
      let matched: string[] = [];
      if (venture) {
        matched    = matchingTags(inv.tags ?? [], venture.biz_summary ?? '');
        const tagScore = Math.min(matched.length * WEIGHTS.tagMatchPerTag, WEIGHTS.tagMatchMax);
        const modeOk   = modeCompatible(inv.mode_default ?? 'どちらでも', venture.availability?.mode ?? 'どちらでも');
        score = tagScore + (modeOk ? WEIGHTS.modeMatch : 0);
      }
      return { investor: inv, slots: invSlots, score, matchedTags: matched };
    })
    .sort((a, b) => (b.score ?? 0) - (a.score ?? 0));

  return NextResponse.json(result);
}
