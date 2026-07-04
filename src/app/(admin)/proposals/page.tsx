import { createClient } from '@/lib/supabase/server';
import GenerateProposalsButton from '@/components/admin/GenerateProposalsButton';
import ProposalsClient from '@/components/admin/ProposalsClient';

export default async function ProposalsPage() {
  const supabase = await createClient();

  const [
    { data: pending },
    { data: declined },
  ] = await Promise.all([
    supabase
      .from('proposals')
      .select(`
        id, venture_id, investor_id, slot_id, score, has_conflict, no_slot, reason, status, generated_at,
        ventures(id, name, contact_name, status),
        investors(id, name, color),
        slots(id, start_time, end_time, sessions(id, date))
      `)
      .eq('status', '提案中')
      .order('generated_at', { ascending: false }),

    supabase
      .from('proposals')
      .select(`
        id, venture_id, investor_id, slot_id, score, has_conflict, no_slot, reason, status, generated_at,
        ventures(id, name, contact_name, status),
        investors(id, name, color),
        slots(id, start_time, end_time, sessions(id, date))
      `)
      .eq('status', '見送り')
      .order('generated_at', { ascending: false })
      .limit(100),
  ]);

  return (
    <div className="p-4 md:p-6 max-w-4xl">
      <div className="flex items-center justify-between mb-6 flex-wrap gap-2">
        <div>
          <h1 className="font-heading text-2xl" style={{ color: 'var(--navy)' }}>自動提案</h1>
          <p className="text-sm mt-1" style={{ color: 'var(--navy)', opacity: 0.6 }}>
            マッチング候補の確認と承認
          </p>
        </div>
        <GenerateProposalsButton />
      </div>

      <ProposalsClient
        pending={(pending ?? []) as any}
        declined={(declined ?? []) as any}
      />
    </div>
  );
}
