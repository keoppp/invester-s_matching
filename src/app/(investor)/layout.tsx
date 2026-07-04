import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: '日程登録 | 日本ベンチャー支援協会',
  description: '投資家向け：プロフィールと商談会日程の登録',
};

export default function InvestorLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen" style={{ background: '#f8f7f4' }}>
      <header className="border-b" style={{ background: 'white', borderColor: '#e0ddd3' }}>
        <div className="max-w-3xl mx-auto px-4 py-4">
          <span className="font-heading text-xl" style={{ color: '#22304d' }}>日本ベンチャー支援協会</span>
          <p className="text-xs mt-0.5" style={{ color: '#22304d', opacity: 0.5 }}>投資家向け登録フォーム</p>
        </div>
      </header>
      {children}
      <footer className="border-t mt-16 py-8 text-center text-sm" style={{ borderColor: '#e0ddd3', color: '#22304d', opacity: 0.5 }}>
        <p>© 日本ベンチャー支援協会</p>
      </footer>
    </div>
  );
}
