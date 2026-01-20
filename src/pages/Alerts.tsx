import React from 'react';
import { AlertList } from '../components/AlertList';
import { useDashboardStore } from '../store/useDashboardStore';

export const Alerts: React.FC = () => {
  const { computeAlerts } = useDashboardStore();
  const alerts = computeAlerts();

  return (
    <div className="space-y-3">
      <p className="text-sm font-semibold text-slate-900">System alerts</p>
      <AlertList alerts={alerts} />
    </div>
  );
};
