'use client';

import { useState } from 'react';
import { Search, CheckCircle, Clock, XCircle, AlertCircle, CalendarDays, Globe, Video, MapPin, FileCheck } from 'lucide-react';

const STATUS_CONFIG: Record<string, { label: string; color: string; icon: typeof Clock; bg: string }> = {
  '未対応': { label: '受付済み・審査中', color: '#b07d22', icon: Clock, bg: '#fef9ee' },
  '提案待ち': { label: '投資家選定中', color: '#2d5b8a', icon: Search, bg: '#eff6ff' },
  'マッチング済み': { label: 'マッチング完了', color: '#2e7d5b', icon: CheckCircle, bg: '#f0fdf4' },
  '見送り': { label: '今回は見送り', color: '#6b7280', icon: XCircle, bg: '#f9fafb' },
};

const SLOT_STATUS_LABEL: Record<string, string> = {
  '仮予約': '仮予約',
  '確定': '確定',
  '照合済み': '確定',
};

const inp = "w-full rounded-lg px-3 py-2 text-sm border outline-none focus:ring-2 focus:ring-blue-200";
const inpStyle = { background: 'white', borderColor: '#e0ddd3', color: '#22304d' };

export default function ConfirmPage() {
  const [ref, setRef] = useState('');
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState<any>(null);

  async function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    if (!ref.trim() || !email.trim()) return;
    setLoading(true);
    setError('');
    setResult(null);

    const params = new URLSearchParams({ ref: ref.trim(), email: email.trim() });
    const res = await fetch(`/api/venture-status?${params}`);
    const json = await res.json();

    if (!res.ok) {
      setError(json.error ?? '確認に失敗しました');
    } else {
      setResult(json);
    }
    setLoading(false);
  }

  const cfg = result ? STATUS_CONFIG[result.status] ?? STATUS_CONFIG['未対応'] : null;

  return (
    <div className="max-w-xl mx-auto px-4 py-12">
      <div className="mb-8 text-center">
        <h1 className="font-heading text-3xl mb-2" style={{ color: '#22304d' }}>申込状況の確認</h1>
        <p className="text-sm" style={{ color: '#22304d', opacity: 0.6 }}>
          受付番号と申込時のメールアドレスを入力してください
        </p>
      </div>

      <form onSubmit={handleSearch} className="rounded-xl border p-6 space-y-4 mb-6"
        style={{ background: 'white', borderColor: '#e0ddd3' }}>
        <div>
          <label className="block text-xs font-medium mb-1" style={{ color: '#22304d' }}>受付番号</label>
          <input value={ref} onChange={e => setRef(e.target.value)}
            className={inp} style={inpStyle}
            placeholder="V01000" autoCapitalize="characters" />
        </div>
        <div>
          <label className="block text-xs font-medium mb-1" style={{ color: '#22304d' }}>申込時のメールアドレス</label>
          <input type="email" value={email} onChange={e => setEmail(e.target.value)}
            className={inp} style={inpStyle}
            placeholder="example@example.co.jp" />
        </div>
        {error && (
          <div className="flex items-center gap-2 text-sm text-red-700 bg-red-50 rounded-lg px-3 py-2">
            <AlertCircle size={14} className="flex-shrink-0" />{error}
          </div>
        )}
        <button type="submit" disabled={loading || !ref || !email}
          className="w-full flex items-center justify-center gap-2 rounded-lg py-2.5 text-sm font-medium text-white disabled:opacity-50"
          style={{ background: '#22304d' }}>
          <Search size={14} />{loading ? '確認中…' : '状況を確認する'}
        </button>
      </form>

      {result && cfg && (
        <div className="space-y-4">
          {/* ステータスカード */}
          <div className="rounded-xl border p-5" style={{ background: cfg.bg, borderColor: cfg.color + '40' }}>
            <div className="flex items-start gap-3">
              <cfg.icon size={20} style={{ color: cfg.color, flexShrink: 0, marginTop: 2 }} />
              <div>
                <p className="text-xs font-medium mb-0.5" style={{ color: cfg.color }}>{cfg.label}</p>
                <p className="font-heading text-lg" style={{ color: '#22304d' }}>{result.name}</p>
                <p className="text-xs mt-0.5" style={{ color: '#22304d', opacity: 0.6 }}>
                  受付番号: <span className="font-mono-jp">{result.ref_no}</span>
                  　申込日: {new Date(result.created_at).toLocaleDateString('ja-JP')}
                </p>
              </div>
            </div>
          </div>

          {/* 資料提出状況 */}
          <div className="rounded-xl border p-4" style={{ background: 'white', borderColor: '#e0ddd3' }}>
            <h2 className="text-xs font-medium mb-3 flex items-center gap-1.5" style={{ color: '#22304d', opacity: 0.6 }}>
              <FileCheck size={13} />提出資料の状況
            </h2>
            <div className="flex gap-4 flex-wrap">
              {[
                { label: '会社HP', ok: result.docs.hp },
                { label: 'プレゼン資料', ok: result.docs.pres },
                { label: '企業情報シート', ok: result.docs.sheet },
              ].map(d => (
                <span key={d.label} className="flex items-center gap-1.5 text-sm">
                  {d.ok
                    ? <CheckCircle size={14} className="text-green-600" />
                    : <AlertCircle size={14} className="text-amber-500" />
                  }
                  <span style={{ color: '#22304d' }}>{d.label}</span>
                  <span className="text-xs" style={{ color: d.ok ? '#2e7d5b' : '#b07d22' }}>
                    {d.ok ? '提出済み' : '未提出'}
                  </span>
                </span>
              ))}
            </div>
            {(!result.docs.hp || !result.docs.pres || !result.docs.sheet) && (
              <p className="text-xs mt-3 p-2 rounded" style={{ background: '#fef9ee', color: '#b07d22' }}>
                資料が3点揃った時点で面談の日程が確定します。事務局にご連絡いただくか、こちらからお知らせします。
              </p>
            )}
          </div>

          {/* 面談日程 */}
          {result.meetings.length > 0 ? (
            <div className="space-y-3">
              <h2 className="text-xs font-medium" style={{ color: '#22304d', opacity: 0.6 }}>
                <CalendarDays size={13} className="inline mr-1" />面談日程
              </h2>
              {result.meetings.map((m: any) => (
                <div key={m.slot_id} className="rounded-xl border p-4"
                  style={{ background: 'white', borderColor: '#e0ddd3' }}>
                  <div className="flex items-center justify-between mb-2 flex-wrap gap-2">
                    <div>
                      <p className="font-mono-jp text-lg font-medium" style={{ color: '#22304d' }}>
                        {m.date && new Date(m.date + 'T00:00:00').toLocaleDateString('ja-JP', {
                          year: 'numeric', month: 'long', day: 'numeric', weekday: 'short'
                        })}
                      </p>
                      <p className="font-mono-jp text-sm" style={{ color: '#22304d', opacity: 0.7 }}>
                        {m.start_time?.slice(0, 5)} 〜 {m.end_time?.slice(0, 5)}
                      </p>
                    </div>
                    <span className="text-xs px-2 py-1 rounded-full font-medium"
                      style={{
                        background: m.status === '確定' || m.status === '照合済み' ? '#dcfce7' : '#dbeafe',
                        color: m.status === '確定' || m.status === '照合済み' ? '#166534' : '#1e40af',
                      }}>
                      {SLOT_STATUS_LABEL[m.status] ?? m.status}
                    </span>
                  </div>

                  {/* 投資家情報 */}
                  {m.investor?.name && (
                    <div className="mt-2 pt-2 border-t" style={{ borderColor: '#e0ddd3' }}>
                      <p className="text-xs font-medium" style={{ color: '#22304d' }}>
                        {m.investor.name}
                        {m.investor.org && <span className="font-normal opacity-70 ml-1">（{m.investor.org}）</span>}
                      </p>
                      {m.investor.role && (
                        <p className="text-xs opacity-60" style={{ color: '#22304d' }}>{m.investor.role}</p>
                      )}
                    </div>
                  )}

                  {/* 開催形式 */}
                  <div className="mt-2 pt-2 border-t flex items-center gap-2 text-xs" style={{ borderColor: '#e0ddd3' }}>
                    {m.is_online ? (
                      <>
                        <Video size={13} style={{ color: '#2d5b8a' }} />
                        <span style={{ color: '#22304d' }}>オンライン</span>
                        {m.zoom_url && (
                          <a href={m.zoom_url} target="_blank" rel="noopener noreferrer"
                            className="ml-1 underline" style={{ color: '#2d5b8a' }}>
                            参加リンク
                          </a>
                        )}
                        {!m.zoom_url && (
                          <span style={{ color: '#22304d', opacity: 0.5 }}>（URLは後日お知らせします）</span>
                        )}
                      </>
                    ) : (
                      <>
                        <MapPin size={13} style={{ color: '#22304d', opacity: 0.5 }} />
                        <span style={{ color: '#22304d' }}>{m.venue ?? '会場は後日お知らせします'}</span>
                      </>
                    )}
                  </div>
                </div>
              ))}
            </div>
          ) : result.status === 'マッチング済み' ? (
            <div className="rounded-xl border p-4 text-center text-sm"
              style={{ background: 'white', borderColor: '#e0ddd3', color: '#22304d', opacity: 0.7 }}>
              日程調整中です。事務局よりご連絡いたします。
            </div>
          ) : null}
        </div>
      )}
    </div>
  );
}
