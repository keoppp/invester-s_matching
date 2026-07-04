import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: '面談申込 | 日本ベンチャー支援協会',
  description: '投資家との面談を申し込む。日本ベンチャー支援協会が最適な投資家とのマッチングをサポートします。',
};

export default function VentureLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen" style={{ background: '#f8f7f4' }}>
      {/* Header */}
      <header className="border-b" style={{ background: 'white', borderColor: '#e0ddd3' }}>
        <div className="max-w-5xl mx-auto px-4 py-4 flex items-center justify-between">
          <div>
            <span className="font-heading text-xl" style={{ color: '#22304d' }}>日本ベンチャー支援協会</span>
          </div>
          <nav className="flex gap-4 text-sm" style={{ color: '#22304d' }}>
            <a href="/" className="hover:underline opacity-70">投資家一覧</a>
            <a href="/apply" className="px-3 py-1.5 rounded-lg text-white text-sm"
              style={{ background: '#22304d' }}>面談を申し込む</a>
          </nav>
        </div>
      </header>
      {children}
      <footer className="border-t mt-16 py-8 text-center text-sm" style={{ borderColor: '#e0ddd3', color: '#22304d', opacity: 0.5 }}>
        <p>© 日本ベンチャー支援協会 商談台帳システム</p>
      </footer>
    </div>
  );
}
