'use client';

import { useState } from 'react';
import { User, CalendarDays, ClipboardList } from 'lucide-react';
import ProfileEditor from './ProfileEditor';
import AvailabilityCalendar from './AvailabilityCalendar';
import MeetingsList from './MeetingsList';
import type { InvestorProfile } from '@/lib/investor-token';

type Tab = 'profile' | 'availability' | 'meetings';

interface Props {
  investor: InvestorProfile;
  token: string;
}

export default function InvestorApp({ investor, token }: Props) {
  const [tab, setTab] = useState<Tab>('availability');

  const tabs: { id: Tab; label: string; icon: React.ElementType }[] = [
    { id: 'availability', label: '空き日程',   icon: CalendarDays },
    { id: 'profile',      label: 'プロフィール', icon: User },
    { id: 'meetings',     label: '商談予定',    icon: ClipboardList },
  ];

  return (
    <div>
      {/* Welcome */}
      <div className="mb-5">
        <h1 className="font-heading text-2xl" style={{ color: '#22304d' }}>{investor.name} 様</h1>
        <p className="text-sm mt-0.5 opacity-60" style={{ color: '#22304d' }}>
          {investor.org}{investor.org && investor.role ? ' · ' : ''}{investor.role}
        </p>
      </div>

      {/* Tab bar */}
      <div className="flex gap-1 mb-6 rounded-xl p-1" style={{ background: '#ede9e0' }}>
        {tabs.map(({ id, label, icon: Icon }) => (
          <button key={id} onClick={() => setTab(id)}
            className="flex-1 flex items-center justify-center gap-2 py-2 rounded-lg text-sm font-medium transition-all"
            style={{
              background: tab === id ? 'white' : 'transparent',
              color: '#22304d',
              boxShadow: tab === id ? '0 1px 3px rgba(0,0,0,0.08)' : 'none',
              opacity: tab === id ? 1 : 0.6,
            }}>
            <Icon size={15} />
            {label}
          </button>
        ))}
      </div>

      {tab === 'availability' && <AvailabilityCalendar token={token} slotMinutes={investor.slot_minutes} />}
      {tab === 'profile'      && <ProfileEditor investor={investor} token={token} />}
      {tab === 'meetings'     && <MeetingsList token={token} />}
    </div>
  );
}
