import { createClient } from '@/lib/supabase/server';
import Link from 'next/link';
import { ArrowRight, Users, Shield, Clock } from 'lucide-react';
import type { Investor } from '@/lib/types';

export default async function VentureLandingPage() {
  const supabase = await createClient();
  const { data: investors } = await supabase
    .from('investors')
    .select('id, name, org, role, bio, tags, mode_default, color')
    .eq('is_active', true)
    .order('name');

  return (
    <main>
      {/* Hero */}
      <section className="py-16 md:py-24" style={{ background: 'white' }}>
        <div className="max-w-4xl mx-auto px-4 text-center">
          <p className="text-sm font-medium mb-4 inline-block px-3 py-1 rounded-full"
            style={{ background: '#f4f2ec', color: '#22304d' }}>
            投資家×ベンチャー マッチングサービス
          </p>
          <h1 className="font-heading text-4xl md:text-5xl mb-6 leading-tight" style={{ color: '#22304d' }}>
            あなたのビジネスに最適な<br />
            投資家と出会う
          </h1>
          <p className="text-lg mb-8 max-w-2xl mx-auto" style={{ color: '#22304d', opacity: 0.7 }}>
            日本ベンチャー支援協会が、事業ステージや領域に合わせた投資家とのマッチングを丁寧にサポートします。
          </p>
          <div className="flex items-center justify-center gap-4 flex-wrap">
            <Link href="/apply"
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl text-white font-medium text-lg"
              style={{ background: '#22304d' }}>
              面談を申し込む
              <ArrowRight size={20} />
            </Link>
            <Link href="/confirm"
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl font-medium text-base border"
              style={{ borderColor: '#e0ddd3', color: '#22304d' }}>
              申込状況を確認する
            </Link>
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="py-12 max-w-5xl mx-auto px-4">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[
            { icon: Users, title: '厳選された投資家', desc: '実績のある投資家のみが在籍。各分野のスペシャリストが直接面談します。' },
            { icon: Shield, title: '事務局が丁寧にサポート', desc: '投資家の選定から日程調整まで、すべて事務局がコーディネートします。' },
            { icon: Clock, title: 'スムーズな日程調整', desc: '申込後、事務局から最適な投資家と日程をご提案。手間いらずの調整。' },
          ].map(f => (
            <div key={f.title} className="rounded-xl border p-6" style={{ background: 'white', borderColor: '#e0ddd3' }}>
              <f.icon size={28} className="mb-3" style={{ color: '#22304d' }} />
              <h3 className="font-medium mb-2" style={{ color: '#22304d' }}>{f.title}</h3>
              <p className="text-sm" style={{ color: '#22304d', opacity: 0.7 }}>{f.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Investor roster */}
      <section className="py-12 max-w-5xl mx-auto px-4">
        <div className="mb-8 text-center">
          <h2 className="font-heading text-3xl mb-3" style={{ color: '#22304d' }}>在籍投資家一覧</h2>
          <p className="text-sm max-w-xl mx-auto" style={{ color: '#22304d', opacity: 0.6 }}>
            ※ 面談する投資家は事務局が申込内容をもとに選定します。投資家の指定はできません。
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {investors?.map((inv: any) => (
            <div key={inv.id} className="rounded-xl border p-4" style={{ background: 'white', borderColor: '#e0ddd3' }}>
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-full flex items-center justify-center text-white font-medium flex-shrink-0"
                  style={{ background: inv.color }}>
                  {inv.name.slice(0, 1)}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-medium" style={{ color: '#22304d' }}>{inv.name}</p>
                  {inv.org && <p className="text-xs opacity-60 truncate" style={{ color: '#22304d' }}>{inv.org}</p>}
                  {inv.role && <p className="text-xs opacity-50 truncate" style={{ color: '#22304d' }}>{inv.role}</p>}
                </div>
              </div>
              {inv.bio && (
                <p className="text-sm mt-3 line-clamp-3" style={{ color: '#22304d', opacity: 0.75 }}>{inv.bio}</p>
              )}
              {inv.tags?.length > 0 && (
                <div className="flex flex-wrap gap-1 mt-3">
                  {inv.tags.map((tag: string) => (
                    <span key={tag} className="text-xs px-2 py-0.5 rounded-full"
                      style={{ background: '#f4f2ec', color: '#22304d' }}>{tag}</span>
                  ))}
                </div>
              )}
              <div className="mt-3 text-xs" style={{ color: '#22304d', opacity: 0.5 }}>
                {inv.mode_default === 'オンライン' ? '💻 オンライン面談' :
                 inv.mode_default === '対面' ? '🤝 対面面談' : '🤝💻 対面・オンライン可'}
              </div>
            </div>
          ))}
        </div>

        <div className="text-center mt-8">
          <Link href="/apply"
            className="inline-flex items-center gap-2 px-6 py-3 rounded-xl text-white font-medium"
            style={{ background: '#22304d' }}>
            面談を申し込む
            <ArrowRight size={16} />
          </Link>
        </div>
      </section>
    </main>
  );
}
