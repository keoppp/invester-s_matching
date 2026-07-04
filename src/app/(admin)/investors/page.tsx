import { createClient } from '@/lib/supabase/server';
import Link from 'next/link';
import { Plus, UserCircle } from 'lucide-react';
import { InvestorRow } from '@/components/admin/InvestorRow';

export default async function InvestorsPage() {
  const supabase = await createClient();
  const { data: investors } = await supabase
    .from('investors')
    .select('id, name, org, color, is_active, access_token, sessions(id)')
    .order('name');

  return (
    <div className="p-4 md:p-6 max-w-4xl">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="font-heading text-2xl" style={{ color: 'var(--navy)' }}>投資家名簿</h1>
          <p className="text-sm mt-1" style={{ color: 'var(--navy)', opacity: 0.6 }}>在籍投資家の管理</p>
        </div>
        <Link href="/investors/new"
          className="flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium text-white"
          style={{ background: 'var(--navy)' }}>
          <Plus size={16} />追加
        </Link>
      </div>

      <div className="space-y-2">
        {investors?.map((inv: any) => (
          <InvestorRow key={inv.id} inv={inv} />
        ))}
        {!investors?.length && (
          <div className="rounded-xl border p-8 text-center" style={{ background: 'var(--card)', borderColor: 'var(--ruled)' }}>
            <UserCircle size={28} className="mx-auto mb-2" style={{ color: 'var(--navy)', opacity: 0.3 }} />
            <p className="text-sm" style={{ color: 'var(--navy)', opacity: 0.5 }}>投資家が登録されていません</p>
          </div>
        )}
      </div>
    </div>
  );
}
