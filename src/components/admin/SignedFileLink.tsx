'use client';

import { useState } from 'react';
import { FileText, ExternalLink, Loader2 } from 'lucide-react';

interface Props {
  path: string | null | undefined;
  label: string;
}

export default function SignedFileLink({ path, label }: Props) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  if (!path) {
    return (
      <span className="text-xs flex items-center gap-1 text-gray-400">
        <FileText size={12} />{label}（未提出）
      </span>
    );
  }

  async function open() {
    setLoading(true);
    setError('');
    try {
      const res = await fetch(`/api/signed-url?path=${encodeURIComponent(path!)}`);
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? 'エラー');
      window.open(json.url, '_blank', 'noopener,noreferrer');
    } catch (e: any) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="inline-flex flex-col">
      <button
        onClick={open}
        disabled={loading}
        className="text-xs flex items-center gap-1 hover:underline disabled:opacity-50"
        style={{ color: '#2d5b8a' }}
      >
        {loading
          ? <Loader2 size={12} className="animate-spin" />
          : <FileText size={12} />
        }
        {label}
        <ExternalLink size={11} />
      </button>
      {error && <span className="text-xs text-red-600 mt-0.5">{error}</span>}
    </div>
  );
}
