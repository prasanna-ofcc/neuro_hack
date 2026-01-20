import React, { ReactNode } from 'react';

interface Props {
  title: string;
  subtitle?: string;
  actionSlot?: ReactNode;
  children: ReactNode;
}

export const ChartCard: React.FC<Props> = ({ title, subtitle, actionSlot, children }) => {
  return (
    <div className="card p-4">
      <div className="flex items-start justify-between mb-3">
        <div>
          <p className="text-sm font-semibold text-slate-900">{title}</p>
          {subtitle && <p className="text-xs text-slate-500">{subtitle}</p>}
        </div>
        {actionSlot}
      </div>
      <div className="h-64">{children}</div>
    </div>
  );
};
