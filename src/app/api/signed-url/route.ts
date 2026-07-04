import { NextRequest, NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { createClient } from '@/lib/supabase/server';

export async function GET(request: NextRequest) {
  // Auth guard — admin only
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: '認証が必要です' }, { status: 401 });
  }

  const path = request.nextUrl.searchParams.get('path');
  if (!path || path.includes('..')) {
    return NextResponse.json({ error: '無効なパスです' }, { status: 400 });
  }

  const admin = createAdminClient();
  const { data, error } = await admin.storage
    .from('venture-docs')
    .createSignedUrl(path, 3600); // 1 hour

  if (error || !data) {
    return NextResponse.json({ error: '署名付きURLの生成に失敗しました' }, { status: 500 });
  }

  return NextResponse.json({ url: data.signedUrl });
}
