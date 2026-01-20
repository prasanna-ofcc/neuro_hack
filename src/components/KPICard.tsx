import React from 'react';
import classNames from 'classnames';

interface Props {
  label: string;
  value: string | number;
  accent?: 'green' | 'blue' | 'red' | 'amber';
  helper?: string;
}

export const KPICard: React.FC<Props> = ({ label, value, accent = 'blue', helper }) => {
  const accentClass = {
    green: 'text-emerald-600',
    blue: 'text-brand.primary',
    red: 'text-risk.high',
    amber: 'text-risk.low',
  }[accent];

  return (
    <div className="card p-4">
      <p className="kpi-label">{label}</p>
      <p className={classNames('kpi-value mt-1', accentClass)}>{value}</p>
      {helper && <p className="text-xs text-slate-500 mt-1">{helper}</p>}
    </div>
  );
};
