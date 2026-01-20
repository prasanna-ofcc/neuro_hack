import React, { ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { useDashboardStore } from '../store/useDashboardStore';
import { TopBar } from './TopBar';
import { Sidebar } from './Sidebar';

interface Props {
  children: ReactNode;
}

export const Layout: React.FC<Props> = ({ children }) => {
  const { role, organization, computeAlerts, setRole } = useDashboardStore();
  const navigate = useNavigate();

  if (!role) return null;
  const alerts = computeAlerts();

  return (
    <div className="flex h-screen bg-slate-50">
      <Sidebar role={role} />
      <div className="flex flex-1 flex-col overflow-hidden">
        <TopBar
          role={role}
          organization={organization}
          alerts={alerts.length}
          onLogout={() => {
            setRole(null as never, organization);
            navigate('/');
          }}
        />
        <main className="flex-1 overflow-y-auto p-6 space-y-6">{children}</main>
      </div>
    </div>
  );
};
