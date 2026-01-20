import React from 'react';
import { AlertItem } from '../types';
import { ExclamationTriangleIcon } from '@heroicons/react/24/solid';

interface Props {
  alerts: AlertItem[];
}

const severityClasses = {
  info: 'bg-blue-50 text-blue-800 border-blue-100',
  warning: 'bg-amber-50 text-amber-800 border-amber-100',
  critical: 'bg-red-50 text-red-800 border-red-100',
};

export const AlertList: React.FC<Props> = ({ alerts }) => {
  if (!alerts.length) return <div className="card p-4 text-slate-500">No alerts right now.</div>;

  return (
    <div className="flex flex-col gap-2">
      {alerts.map(alert => (
        <div
          key={alert.id}
          className={`card flex items-start gap-3 border ${severityClasses[alert.severity]} p-3`}
        >
          <ExclamationTriangleIcon className="w-5 h-5 mt-0.5" />
          <div>
            <p className="text-sm font-semibold capitalize">{alert.type} alert</p>
            <p className="text-sm text-slate-800">{alert.message}</p>
          </div>
        </div>
      ))}
    </div>
  );
};
