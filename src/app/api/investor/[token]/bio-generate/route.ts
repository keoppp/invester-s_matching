import { NextRequest, NextResponse } from 'next/server';
import Anthropic from '@anthropic-ai/sdk';
import { getInvestorByToken } from '@/lib/investor-token';
import { z } from 'zod';

const schema = z.object({
  hints: z.string().min(1).max(2000),
});

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ token: string }> }
) {
  const { token } = await params;
  const investor = await getInvestorByToken(token);
  if (!investor) return NextResponse.json({ error: '無効なトークンです' }, { status: 404 });

  const parsed = schema.safeParse(await request.json().catch(() => ({})));
  if (!parsed.success) return NextResponse.json({ error: '入力が不正です' }, { status: 400 });

  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) return NextResponse.json({ error: 'AI生成が設定されていません' }, { status: 503 });

  const client = new Anthropic({ apiKey });

  const prompt = `あなたはプロのライターです。以下の情報をもとに、投資家の紹介文を日本語で書いてください。

【投資家名】${investor.name}${investor.org ? `（${investor.org}）` : ''}
【投資家からの情報】
${parsed.data.hints}

【要件】
- 200〜300字程度
- ベンチャー企業に向けて、この投資家に相談・商談したいと思わせる文章
- 投資領域・実績・支援スタイルを自然に盛り込む
- 一人称は使わない（三人称または体言止め）
- 紹介文のみ出力（前置き・説明不要）`;

  try {
    const response = await client.messages.create({
      model:      'claude-haiku-4-5-20251001',
      max_tokens: 600,
      messages:   [{ role: 'user', content: prompt }],
    });

    const bio = response.content
      .filter(b => b.type === 'text')
      .map(b => (b as { type: 'text'; text: string }).text)
      .join('');

    return NextResponse.json({ bio: bio.trim() });
  } catch (err) {
    console.error('Anthropic error:', err);
    return NextResponse.json({ error: 'AI生成に失敗しました' }, { status: 500 });
  }
}
