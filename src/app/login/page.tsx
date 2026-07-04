'use client';

import { useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import { useRouter } from 'next/navigation';
import { z } from 'zod';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Lock, Mail, ArrowRight } from 'lucide-react';

const schema = z.object({
  email: z.string().email('正しいメールアドレスを入力してください'),
  password: z.string().min(6, '6文字以上で入力してください'),
});
type FormData = z.infer<typeof schema>;

export default function LoginPage() {
  const [mode, setMode] = useState<'password' | 'magic'>('password');
  const [loading, setLoading] = useState(false);
  const [magicSent, setMagicSent] = useState(false);
  const [error, setError] = useState('');
  const router = useRouter();
  const supabase = createClient();

  const { register, handleSubmit, formState: { errors }, getValues } = useForm<FormData>({
    resolver: zodResolver(schema),
  });

  async function onPasswordLogin(data: FormData) {
    setLoading(true);
    setError('');
    const { error } = await supabase.auth.signInWithPassword({
      email: data.email,
      password: data.password,
    });
    if (error) {
      setError('メールアドレスまたはパスワードが違います');
    } else {
      router.push('/dashboard');
    }
    setLoading(false);
  }

  async function onMagicLink() {
    setLoading(true);
    setError('');
    const email = getValues('email');
    if (!email || !z.string().email().safeParse(email).success) {
      setError('メールアドレスを入力してください');
      setLoading(false);
      return;
    }
    const { error } = await supabase.auth.signInWithOtp({
      email,
      options: { emailRedirectTo: `${window.location.origin}/dashboard` },
    });
    if (error) {
      setError('送信に失敗しました。時間を置いて再試行してください。');
    } else {
      setMagicSent(true);
    }
    setLoading(false);
  }

  if (magicSent) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4" style={{ background: 'var(--paper)' }}>
        <div className="w-full max-w-sm text-center">
          <div className="w-16 h-16 rounded-full bg-green-100 flex items-center justify-center mx-auto mb-4">
            <Mail size={28} className="text-green-700" />
          </div>
          <h1 className="text-xl font-bold mb-2" style={{ color: 'var(--navy)' }}>メールを確認してください</h1>
          <p className="text-sm text-gray-600">ログインリンクを送信しました。メールのリンクをクリックしてログインしてください。</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-4" style={{ background: 'var(--paper)' }}>
      <div className="w-full max-w-sm">
        <div className="text-center mb-8">
          <h1 className="font-heading text-3xl mb-1" style={{ color: 'var(--navy)' }}>商談台帳</h1>
          <p className="text-sm" style={{ color: 'var(--navy)', opacity: 0.6 }}>日本ベンチャー支援協会 管理システム</p>
        </div>

        <div className="rounded-xl p-6 shadow-sm border" style={{ background: 'var(--card)', borderColor: 'var(--ruled)' }}>
          <div className="flex items-center gap-2 mb-6">
            <Lock size={16} style={{ color: 'var(--navy)' }} />
            <h2 className="font-medium text-sm" style={{ color: 'var(--navy)' }}>管理者ログイン</h2>
          </div>

          <form onSubmit={handleSubmit(onPasswordLogin)} className="space-y-4">
            <div>
              <label className="block text-xs font-medium mb-1" style={{ color: 'var(--navy)' }}>
                メールアドレス
              </label>
              <input
                type="email"
                {...register('email')}
                className="w-full rounded-lg px-3 py-2 text-sm border outline-none focus:ring-2 focus:ring-blue-300"
                style={{ background: 'var(--paper)', borderColor: 'var(--ruled)', color: 'var(--navy)' }}
                placeholder="admin@example.com"
                autoComplete="email"
              />
              {errors.email && <p className="text-xs text-red-600 mt-1">{errors.email.message}</p>}
            </div>

            {mode === 'password' && (
              <div>
                <label className="block text-xs font-medium mb-1" style={{ color: 'var(--navy)' }}>
                  パスワード
                </label>
                <input
                  type="password"
                  {...register('password')}
                  className="w-full rounded-lg px-3 py-2 text-sm border outline-none focus:ring-2 focus:ring-blue-300"
                  style={{ background: 'var(--paper)', borderColor: 'var(--ruled)', color: 'var(--navy)' }}
                  placeholder="••••••••"
                  autoComplete="current-password"
                />
                {errors.password && <p className="text-xs text-red-600 mt-1">{errors.password.message}</p>}
              </div>
            )}

            {error && (
              <p className="text-xs text-red-600 bg-red-50 rounded p-2">{error}</p>
            )}

            {mode === 'password' ? (
              <button
                type="submit"
                disabled={loading}
                className="w-full flex items-center justify-center gap-2 rounded-lg py-2.5 text-sm font-medium text-white transition-opacity disabled:opacity-50"
                style={{ background: 'var(--navy)' }}
              >
                {loading ? '確認中…' : 'ログイン'}
                <ArrowRight size={14} />
              </button>
            ) : (
              <button
                type="button"
                onClick={onMagicLink}
                disabled={loading}
                className="w-full flex items-center justify-center gap-2 rounded-lg py-2.5 text-sm font-medium text-white transition-opacity disabled:opacity-50"
                style={{ background: 'var(--navy)' }}
              >
                {loading ? '送信中…' : 'メールでログインリンクを送る'}
                <Mail size={14} />
              </button>
            )}
          </form>

          <div className="mt-4 pt-4 border-t text-center" style={{ borderColor: 'var(--ruled)' }}>
            <button
              onClick={() => setMode(mode === 'password' ? 'magic' : 'password')}
              className="text-xs hover:underline"
              style={{ color: 'var(--status-tentative)' }}
            >
              {mode === 'password' ? 'パスワードなしでログイン（メールリンク）' : 'パスワードでログイン'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
