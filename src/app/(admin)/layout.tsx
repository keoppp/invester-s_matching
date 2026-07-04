import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import AdminNav from '@/components/admin/AdminNav';
import { ToastProvider } from '@/components/ui/Toast';

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    redirect('/login');
  }

  return (
    <div className="min-h-screen flex" style={{ background: 'var(--paper)' }}>
      <AdminNav />
      <main className="flex-1 overflow-auto md:ml-56 min-h-screen">
        {children}
      </main>
      <ToastProvider />
    </div>
  );
}
