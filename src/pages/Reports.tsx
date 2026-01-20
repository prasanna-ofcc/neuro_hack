import React from 'react';
import { useDashboardStore } from '../store/useDashboardStore';

export const Reports: React.FC = () => {
  const { purchaseOrders, vendors } = useDashboardStore();

  const delivered = purchaseOrders.filter(o => o.status === 'delivered').length;
  const delayed = purchaseOrders.filter(o => o.status === 'delayed').length;

  return (
    <div className="grid grid-cols-2 gap-4">
      <div className="card p-4">
        <p className="text-sm font-semibold text-slate-900 mb-2">Fulfillment summary</p>
        <p className="text-sm text-slate-700">Delivered orders: {delivered}</p>
        <p className="text-sm text-slate-700">Delayed orders: {delayed}</p>
      </div>
      <div className="card p-4">
        <p className="text-sm font-semibold text-slate-900 mb-2">Vendors</p>
        <ul className="text-sm text-slate-700 space-y-2">
          {vendors.map(v => (
            <li key={v.id} className="flex justify-between">
              <span>{v.name}</span>
              <span>{Math.round(v.reliabilityScore * 100)}% reliability</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
};
