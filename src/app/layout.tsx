import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: '商談台帳 | 日本ベンチャー支援協会',
  description: '投資家×ベンチャー マッチング運用システム',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ja">
      <body>{children}</body>
    </html>
  );
}
