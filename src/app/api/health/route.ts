import { createAdminClient } from '@/lib/supabase/admin';
import { NextResponse } from 'next/server';

export async function GET() {
  const admin = createAdminClient();

  const [investors, ventures, sessions] = await Promise.all([
    admin.from('investors').select('id', { count: 'exact', head: true }),
    admin.from('ventures').select('id', { count: 'exact', head: true }),
    admin.from('sessions').select('id', { count: 'exact', head: true }),
  ]);

  const ok = !investors.error && !ventures.error && !sessions.error;

  return NextResponse.json({
    ok,
    tables: {
      investors: investors.error ? `ERROR: ${investors.error.message}` : `${investors.count}件`,
      ventures:  ventures.error  ? `ERROR: ${ventures.error.message}`  : `${ventures.count}件`,
      sessions:  sessions.error  ? `ERROR: ${sessions.error.message}`  : `${sessions.count}件`,
    },
  }, { status: ok ? 200 : 500 });
}
