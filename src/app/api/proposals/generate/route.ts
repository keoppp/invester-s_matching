import { NextRequest, NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { createClient } from '@/lib/supabase/server';

// ─────────────────────────────────────────────────────────────────────────────
// Scoring configuration — adjust weights here without touching logic
// ─────────────────────────────────────────────────────────────────────────────
export const WEIGHTS = {
  tagMatchPerTag:   15,   // score per investor tag found in venture's biz_summary
  tagMatchMax:      45,   // ceiling for tag-match bonus
  modeMatch:        15,   // investor & venture meeting mode are compatible
  dayMatch:         10,   // session weekday matches venture's preferred days
  slotAvailable:    10,   // bonus for having a real available slot
  ownEventConflict: -25,  // session overlaps a busy own_event (代表の予定)
} as const;

// Max number of investor proposals generated per venture per run
const MAX_INVESTORS_PER_VENTURE = 3;

// ─────────────────────────────────────────────────────────────────────────────
// Pure scoring helpers (easy to unit-test / tune)
// ─────────────────────────────────────────────────────────────────────────────

function modeCompatible(invMode: string, venMode: string): boolean {
  if (invMode === 'どちらでも' || venMode === 'どちらでも') return true;
  return invMode === venMode;
}

function matchingTags(investorTags: string[], bizSummary: string): string[] {
  const text = bizSummary.toLowerCase();
  return (investorTags ?? []).filter(tag => tag && text.includes(tag.toLowerCase()));
}

/** Base score for investor ↔ venture compatibility (independent of specific session). */
function investorBaseScore(
  investor: { tags: string[]; mode_default: string },
  venture:  { biz_summary: string | null; availability: { mode?: string } },
): number {
  const tags     = matchingTags(investor.tags ?? [], venture.biz_summary ?? '');
  const tagScore = Math.min(tags.length * WEIGHTS.tagMatchPerTag, WEIGHTS.tagMatchMax);
  const modeOk   = modeCompatible(
    investor.mode_default ?? 'どちらでも',
    venture.availability?.mode ?? 'どちらでも',
  );
  return tagScore + (modeOk ? WEIGHTS.modeMatch : 0);
}

/** Extra score for a specific session+slot (day pref, own-event conflict). */
function sessionSlotScore(
  session:   { date: string; start_time: string; end_time: string },
  venture:   { availability: { days?: number[] } },
  ownEvents: Array<{ date: string; start_time: string | null; end_time: string | null; is_all_day: boolean }>,
): { bonus: number; hasConflict: boolean; dayMatch: boolean } {
  let bonus = WEIGHTS.slotAvailable;
  let hasConflict = false;

  const dow = new Date(session.date + 'T00:00:00').getDay();
  const preferredDays: number[] = venture.availability?.days ?? [];
  const dayMatch = preferredDays.length > 0 && preferredDays.includes(dow);
  if (dayMatch) bonus += WEIGHTS.dayMatch;

  const conflict = ownEvents.some(ev => {
    if (ev.date !== session.date) return false;
    if (ev.is_all_day) return true;
    if (!ev.start_time || !ev.end_time) return false;
    return ev.start_time < session.end_time && ev.end_time > session.start_time;
  });
  if (conflict) { bonus += WEIGHTS.ownEventConflict; hasConflict = true; }

  return { bonus, hasConflict, dayMatch };
}

/** Human-readable explanation of why this match was made. */
function buildReason(opts: {
  tags:        string[];
  modeOk:      boolean;
  dayMatch:    boolean;
  hasConflict: boolean;
  noSlot:      boolean;
}): string {
  const parts: string[] = [];
  if (opts.tags.length > 0)  parts.push(`投資領域「${opts.tags.join('・')}」が事業内容と一致`);
  if (opts.modeOk)           parts.push('面談形式が一致');
  if (opts.dayMatch)         parts.push('希望曜日に合致');
  if (opts.noSlot)           parts.push('空き枠なし — 商談会の追加が必要');
  if (opts.hasConflict)      parts.push('⚠ 代表の予定と時間帯が重複');
  return parts.join(' / ') || 'スコアベースで選出';
}

// ─────────────────────────────────────────────────────────────────────────────
// Route handler
// ─────────────────────────────────────────────────────────────────────────────

export async function POST(request: NextRequest) {
  // Auth check (user session)
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: '認証が必要です' }, { status: 401 });

  const body = await request.json().catch(() => ({}));
  const targetVentureId = body.venture_id as string | undefined;

  const admin = createAdminClient();
  const today = new Date().toISOString().slice(0, 10);

  // ── 1. Target ventures ──────────────────────────────────────────────────
  const venturesQ = targetVentureId
    ? admin
        .from('ventures')
        .select('id, name, contact_name, biz_summary, availability')
        .eq('id', targetVentureId)
    : admin
        .from('ventures')
        .select('id, name, contact_name, biz_summary, availability')
        .eq('status', '提案待ち');

  const { data: ventures, error: vErr } = await venturesQ;
  if (vErr) return NextResponse.json({ error: vErr.message }, { status: 500 });
  if (!ventures?.length) {
    return NextResponse.json({ generated: 0, skipped: 0, message: '提案待ちの企業がありません' });
  }

  // ── 2. All active investors ──────────────────────────────────────────────
  const { data: investors } = await admin
    .from('investors')
    .select('id, name, tags, mode_default')
    .eq('is_active', true);

  if (!investors?.length) {
    return NextResponse.json({ generated: 0, skipped: 0, message: 'アクティブな投資家がいません' });
  }

  // ── 3. Future sessions with free slots ──────────────────────────────────
  const { data: sessions } = await admin
    .from('sessions')
    .select('id, investor_id, date, start_time, end_time, is_online, slots(id, start_time, end_time, status)')
    .gte('date', today)
    .order('date');

  // ── 4. Own-events (conflict check) ──────────────────────────────────────
  const { data: ownEvents } = await admin
    .from('own_events')
    .select('date, start_time, end_time, is_all_day')
    .gte('date', today)
    .eq('busy', true);

  // ── 5. Existing proposals (dedup) ───────────────────────────────────────
  const ventureIds = ventures.map(v => v.id);
  const { data: existing } = await admin
    .from('proposals')
    .select('venture_id, investor_id')
    .in('venture_id', ventureIds)
    .eq('status', '提案中');
  // mutable set — updated inline so we don't re-propose within the same run
  const existingSet = new Set((existing ?? []).map(p => `${p.venture_id}:${p.investor_id}`));

  let generated = 0;
  let skipped   = 0;
  const details: any[] = [];

  for (const venture of ventures) {
    const avail   = (venture as any).availability ?? {};
    const bizText = (venture as any).biz_summary  ?? '';

    // Score all investors and pick the top N not yet proposed
    const ranked = investors
      .map(inv => ({
        investor:  inv,
        tags:      matchingTags(inv.tags ?? [], bizText),
        modeOk:    modeCompatible(inv.mode_default ?? 'どちらでも', avail.mode ?? 'どちらでも'),
        baseScore: investorBaseScore(inv, { biz_summary: bizText, availability: avail }),
      }))
      .filter(r => !existingSet.has(`${venture.id}:${r.investor.id}`))
      .sort((a, b) => b.baseScore - a.baseScore)
      .slice(0, MAX_INVESTORS_PER_VENTURE);

    if (!ranked.length) { skipped++; continue; }

    for (const { investor, tags, modeOk, baseScore } of ranked) {
      const key = `${venture.id}:${investor.id}`;

      // Find sessions that belong to this investor and have free slots
      const investorSessions = (sessions ?? []).filter(s =>
        s.investor_id === investor.id &&
        (s.slots as any[]).some((sl: any) => sl.status === '空き')
      );

      if (!investorSessions.length) {
        // Propose without slot — admin needs to add a session
        const reason = buildReason({ tags, modeOk, dayMatch: false, hasConflict: false, noSlot: true });
        const { error } = await admin.from('proposals').insert({
          venture_id:  venture.id,
          investor_id: investor.id,
          no_slot:     true,
          score:       baseScore,
          reason,
        });
        if (error) { console.error('proposal insert (no_slot):', error); continue; }
        generated++;
        existingSet.add(key);
        details.push({ venture: venture.name, investor: investor.name, score: baseScore, no_slot: true, reason });
        continue;
      }

      // Find the best session+slot for this investor
      let bestSession:   any  = null;
      let bestSlot:      any  = null;
      let bestTotal:     number = -Infinity;
      let bestConflict:  boolean = false;
      let bestDayMatch:  boolean = false;

      for (const session of investorSessions) {
        const freeSlots = (session.slots as any[]).filter((sl: any) => sl.status === '空き');
        if (!freeSlots.length) continue;

        const { bonus, hasConflict, dayMatch } = sessionSlotScore(
          session,
          { availability: avail },
          (ownEvents ?? []) as any,
        );
        const total = baseScore + bonus;

        if (total > bestTotal) {
          bestTotal    = total;
          bestSession  = session;
          bestSlot     = freeSlots[0];
          bestConflict = hasConflict;
          bestDayMatch = dayMatch;
        }
      }

      if (!bestSession || !bestSlot) continue;

      const reason = buildReason({ tags, modeOk, dayMatch: bestDayMatch, hasConflict: bestConflict, noSlot: false });

      const { error: propErr } = await admin.from('proposals').insert({
        venture_id:   venture.id,
        investor_id:  investor.id,
        session_id:   bestSession.id,
        slot_id:      bestSlot.id,
        has_conflict: bestConflict,
        score:        bestTotal,
        reason,
      });
      if (propErr) { console.error('proposal insert:', propErr); continue; }

      // Reserve the slot
      await admin.from('slots').update({
        status:       '仮予約',
        venture_id:   venture.id,
        contact_name: venture.contact_name,
      }).eq('id', bestSlot.id);

      generated++;
      existingSet.add(key);
      details.push({
        venture:      venture.name,
        investor:     investor.name,
        date:         bestSession.date,
        score:        bestTotal,
        has_conflict: bestConflict,
        reason,
      });
    }
  }

  return NextResponse.json({ generated, skipped, details });
}
