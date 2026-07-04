'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Search, X } from 'lucide-react';

interface Investor {
  id: string;
  name: string;
  color: string | null;
}

interface Props {
  investors: Investor[];
  selectedIds: string[];
  currentWeek: string;
}

export function InvestorFilter({ investors, selectedIds, currentWeek }: Props) {
  const router = useRouter();
  const [query, setQuery] = useState('');
  const hasFilter = selectedIds.length > 0;

  const displayed = query.trim()
    ? investors.filter(inv => inv.name.includes(query.trim()))
    : investors;

  function buildUrl(ids: string[]) {
    const params = new URLSearchParams();
    if (currentWeek) params.set('week', currentWeek);
    if (ids.length > 0) params.set('investors', ids.join(','));
    return `/ledger?${params.toString()}`;
  }

  function toggle(id: string) {
    const next = new Set(selectedIds);
    if (next.has(id)) next.delete(id); else next.add(id);
    router.push(buildUrl([...next]));
  }

  return (
    <div className="flex flex-col gap-2 pt-4 pb-2">

      {/* Title row */}
      <div className="flex items-center justify-between px-2 mb-1">
        <p className="text-xs font-semibold tracking-wide uppercase"
          style={{ color: 'var(--navy)', opacity: 0.4, letterSpacing: '0.06em' }}>
          投資家
        </p>
        {hasFilter && (
          <button onClick={() => router.push(buildUrl([]))}
            className="flex items-center gap-0.5 text-xs px-1.5 py-0.5 rounded"
            style={{ color: 'var(--navy)', opacity: 0.45, background: 'rgba(34,48,77,0.07)' }}>
            <X size={10} />全員
          </button>
        )}
      </div>

      {/* Search */}
      <div className="relative px-1">
        <Search size={11} className="absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
          style={{ color: 'var(--navy)', opacity: 0.35 }} />
        <input
          type="text"
          value={query}
          onChange={e => setQuery(e.target.value)}
          placeholder="名前で検索…"
          className="w-full pl-7 pr-3 py-1.5 text-xs rounded-lg border outline-none focus:ring-1 focus:ring-blue-200"
          style={{
            background: 'var(--card)',
            borderColor: 'var(--ruled)',
            color: 'var(--navy)',
          }}
        />
        {query && (
          <button onClick={() => setQuery('')}
            className="absolute right-3.5 top-1/2 -translate-y-1/2"
            style={{ color: 'var(--navy)', opacity: 0.3 }}>
            <X size={10} />
          </button>
        )}
      </div>

      {/* Filter state indicator */}
      {hasFilter && (
        <p className="text-xs px-2" style={{ color: 'var(--navy)', opacity: 0.45 }}>
          {selectedIds.length}名を表示中
        </p>
      )}

      {/* Investor list */}
      <div className="space-y-0.5 px-1">
        {displayed.length === 0 ? (
          <p className="text-xs text-center py-4" style={{ color: 'var(--navy)', opacity: 0.35 }}>
            見つかりません
          </p>
        ) : displayed.map(inv => {
          const isSelected = selectedIds.includes(inv.id);
          const active = !hasFilter || isSelected;

          return (
            <button key={inv.id} onClick={() => toggle(inv.id)}
              className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-left transition-all"
              style={{
                background: isSelected ? `${inv.color ?? '#22304d'}14` : 'transparent',
              }}>
              {/* Circle indicator: filled when active, ring only when inactive */}
              <span className="w-3 h-3 rounded-full flex-shrink-0 border-2 transition-all"
                style={{
                  background: active ? (inv.color ?? '#22304d') : 'transparent',
                  borderColor: inv.color ?? '#22304d',
                  opacity: active ? 1 : 0.4,
                }} />
              <span className="text-sm leading-tight truncate transition-all"
                style={{
                  color: 'var(--navy)',
                  fontWeight: isSelected ? 600 : 400,
                  opacity: active ? 1 : 0.4,
                }}>
                {inv.name}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
