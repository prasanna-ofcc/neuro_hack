import { BellIcon, PowerIcon } from '@heroicons/react/24/outline';
import React from 'react';
import { Role } from '../types';

const roleLabel: Record<Role, string> = {
  'hospital-admin': 'Hospital Admin',
  'procurement-officer': 'Procurement Officer',
  vendor: 'Vendor',
  'central-authority': 'Central Authority',
};

interface Props {
  role: Role;
  organization: string;
  alerts: number;
  onLogout: () => void;
}

export const TopBar: React.FC<Props> = ({ role, organization, alerts, onLogout }) => {
  return (
    <header className="flex items-center justify-between px-6 py-3 bg-white border-b border-slate-200">
      <div>
        <p className="text-xs uppercase text-slate-500">{organization}</p>
        <h1 className="text-lg font-semibold text-slate-900">{roleLabel[role]}</h1>
      </div>
      <div className="flex items-center gap-4">
        <button className="relative p-2 rounded-full hover:bg-slate-100" aria-label="alerts">
          <BellIcon className="w-6 h-6 text-slate-700" />
          {alerts > 0 && (
            <span className="absolute -top-0.5 -right-0.5 inline-flex h-4 min-w-[16px] items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-semibold text-white">
              {alerts}
            </span>
          )}
        </button>
        <button
          className="flex items-center gap-2 rounded-full bg-slate-900 px-3 py-1 text-sm font-semibold text-white hover:bg-slate-800"
          onClick={onLogout}
        >
          <PowerIcon className="w-5 h-5" />
          Logout
        </button>
      </div>
    </header>
  );
};
