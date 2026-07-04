'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { cn } from '@/lib/utils';
import {
  Inbox, Lightbulb, LayoutDashboard, CalendarDays,
  Users, ClipboardCheck, Building2, UserCircle, LogOut, Menu, X
} from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { useRouter } from 'next/navigation';
import { useState } from 'react';

const navItems = [
  { href: '/dashboard', label: 'ダッシュボード', icon: LayoutDashboard },
  { href: '/inbox', label: '申込受付', icon: Inbox },
  { href: '/proposals', label: '自動提案', icon: Lightbulb },
  { href: '/calendar', label: 'カレンダー', icon: CalendarDays },
  { href: '/sessions', label: '商談会', icon: Users },
  { href: '/verification', label: '予約照合', icon: ClipboardCheck },
  { href: '/ventures', label: '企業・資料', icon: Building2 },
  { href: '/investors', label: '投資家名簿', icon: UserCircle },
];

export default function AdminNav() {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);

  async function handleLogout() {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push('/login');
  }

  return (
    <>
      {/* Desktop sidebar */}
      <nav className="hidden md:flex fixed inset-y-0 left-0 w-56 flex-col z-40"
        style={{ background: 'var(--navy)', color: '#f4f2ec' }}>
        <div className="p-4 border-b border-white/10">
          <span className="font-heading text-lg tracking-wider">商談台帳</span>
          <p className="text-xs text-white/50 mt-0.5">日本ベンチャー支援協会</p>
        </div>
        <div className="flex-1 overflow-y-auto py-2">
          {navItems.map(({ href, label, icon: Icon }) => (
            <Link
              key={href}
              href={href}
              className={cn(
                'flex items-center gap-3 px-4 py-2.5 text-sm transition-colors',
                pathname === href || pathname.startsWith(href + '/')
                  ? 'bg-white/15 text-white font-medium'
                  : 'text-white/70 hover:bg-white/8 hover:text-white'
              )}
            >
              <Icon size={16} />
              {label}
            </Link>
          ))}
        </div>
        <button
          onClick={handleLogout}
          className="flex items-center gap-3 px-4 py-3 text-sm text-white/60 hover:text-white hover:bg-white/8 transition-colors border-t border-white/10"
        >
          <LogOut size={16} />
          ログアウト
        </button>
      </nav>

      {/* Mobile top bar */}
      <div className="md:hidden flex items-center justify-between px-4 py-3 sticky top-0 z-40 border-b"
        style={{ background: 'var(--navy)', borderColor: 'var(--ruled)', color: '#f4f2ec' }}>
        <span className="font-heading text-base">商談台帳</span>
        <button onClick={() => setMobileOpen(!mobileOpen)} aria-label="メニュー">
          {mobileOpen ? <X size={20} /> : <Menu size={20} />}
        </button>
      </div>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div className="md:hidden fixed inset-0 z-30 flex" onClick={() => setMobileOpen(false)}>
          <div className="w-56 flex flex-col" style={{ background: 'var(--navy)', color: '#f4f2ec' }}
            onClick={e => e.stopPropagation()}>
            <div className="h-14 flex items-center px-4 border-b border-white/10">
              <span className="font-heading text-base">商談台帳</span>
            </div>
            {navItems.map(({ href, label, icon: Icon }) => (
              <Link key={href} href={href}
                className={cn(
                  'flex items-center gap-3 px-4 py-3 text-sm',
                  pathname === href ? 'bg-white/15 text-white font-medium' : 'text-white/70'
                )}
                onClick={() => setMobileOpen(false)}>
                <Icon size={16} />
                {label}
              </Link>
            ))}
            <button onClick={handleLogout}
              className="flex items-center gap-3 px-4 py-3 text-sm text-white/60 border-t border-white/10 mt-auto">
              <LogOut size={16} />
              ログアウト
            </button>
          </div>
          <div className="flex-1 bg-black/40" />
        </div>
      )}

      {/* Desktop content offset */}
      <div className="hidden md:block w-56 flex-shrink-0" />
    </>
  );
}
