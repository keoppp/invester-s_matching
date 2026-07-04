import { notFound } from 'next/navigation';
import { getInvestorByToken } from '@/lib/investor-token';
import InvestorApp from '@/components/investor/InvestorApp';

export default async function InvestorTokenPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const investor = await getInvestorByToken(token);
  if (!investor) notFound();

  return <InvestorApp investor={investor} token={token} />;
}
