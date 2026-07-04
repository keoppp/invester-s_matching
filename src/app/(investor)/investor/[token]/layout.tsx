export default function InvestorTokenLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen" style={{ background: '#f8f7f4' }}>
      <header className="border-b sticky top-0 z-10" style={{ background: 'white', borderColor: '#e0ddd3' }}>
        <div className="max-w-3xl mx-auto px-4 py-3 flex items-center justify-between">
          <div>
            <span className="font-heading text-lg" style={{ color: '#22304d' }}>日本ベンチャー支援協会</span>
            <span className="text-xs ml-3 opacity-50" style={{ color: '#22304d' }}>投資家マイページ</span>
          </div>
        </div>
      </header>
      <main className="max-w-3xl mx-auto px-4 py-6">{children}</main>
      <footer className="border-t mt-16 py-6 text-center text-xs" style={{ borderColor: '#e0ddd3', color: '#22304d', opacity: 0.4 }}>
        © 日本ベンチャー支援協会 — このページはあなた専用のURLです。第三者に共有しないでください。
      </footer>
    </div>
  );
}
