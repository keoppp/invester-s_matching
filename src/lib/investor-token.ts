import { createAdminClient } from './supabase/admin';

export type InvestorProfile = {
  id: string;
  name: string;
  org: string | null;
  role: string | null;
  email: string | null;
  phone: string | null;
  bio: string | null;
  tags: string[];
  mode_default: string;
  online_note: string | null;
  color: string;
  is_active: boolean;
  access_token: string;
  company_url: string | null;
  slot_minutes: number;
};

export async function getInvestorByToken(token: string): Promise<InvestorProfile | null> {
  if (!token || token.length < 8) return null;
  const admin = createAdminClient();
  const { data } = await admin
    .from('investors')
    .select('id, name, org, role, email, phone, bio, tags, mode_default, online_note, color, is_active, access_token, company_url, slot_minutes')
    .eq('access_token', token)
    .eq('is_active', true)
    .single();
  return data ?? null;
}
