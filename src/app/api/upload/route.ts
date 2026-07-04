import { NextRequest, NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/admin';

const ALLOWED: Record<string, { types: string[]; maxBytes: number }> = {
  pres: {
    types: [
      'application/pdf',
      'application/vnd.ms-powerpoint',
      'application/vnd.openxmlformats-officedocument.presentationml.presentation',
      'application/vnd.apple.keynote',
    ],
    maxBytes: 20 * 1024 * 1024,
  },
  sheet: {
    types: [
      'application/pdf',
      'application/vnd.ms-excel',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    ],
    maxBytes: 10 * 1024 * 1024,
  },
};

export async function POST(request: NextRequest) {
  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return NextResponse.json({ error: 'リクエスト形式が不正です' }, { status: 400 });
  }

  const file = formData.get('file') as File | null;
  const type = formData.get('type') as string | null;

  if (!file || !type || !ALLOWED[type]) {
    return NextResponse.json({ error: 'ファイルまたは種別が不足しています' }, { status: 400 });
  }

  const rule = ALLOWED[type];

  if (!rule.types.includes(file.type)) {
    return NextResponse.json(
      { error: `許可されていないファイル形式です（${file.type}）` },
      { status: 400 }
    );
  }
  if (file.size > rule.maxBytes) {
    return NextResponse.json(
      { error: `ファイルサイズが上限を超えています（最大${rule.maxBytes / 1024 / 1024}MB）` },
      { status: 400 }
    );
  }

  const ext = file.name.split('.').pop() ?? 'bin';
  const path = `${type}/${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`;

  const buffer = Buffer.from(await file.arrayBuffer());
  const admin = createAdminClient();

  const { data, error } = await admin.storage
    .from('venture-docs')
    .upload(path, buffer, { contentType: file.type, upsert: false });

  if (error) {
    console.error('Storage upload error:', error);
    return NextResponse.json(
      { error: `アップロードに失敗しました: ${error.message}` },
      { status: 500 }
    );
  }

  return NextResponse.json({ path: data.path });
}

export const config = { api: { bodyParser: false } };
