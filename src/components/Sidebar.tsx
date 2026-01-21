import { NavLink } from 'react-router-dom';
import { Role } from '../types';
import { ChartBarIcon, ExclamationTriangleIcon, HomeIcon, TableCellsIcon, CheckCircleIcon, BanknotesIcon, ChartPieIcon, ShieldCheckIcon, TruckIcon } from '@heroicons/react/24/outline';

interface Props {
  role: Role;
}

const baseLinks = [
  { to: '/dashboard', label: 'Dashboard', icon: HomeIcon },
  { to: '/inventory', label: 'Inventory', icon: TableCellsIcon, roles: ['hospital-admin', 'central-authority'] },
  { to: '/provenance', label: 'Drug Provenance', icon: ShieldCheckIcon },
  { to: '/orders', label: 'Orders', icon: TruckIcon, roles: ['hospital-admin', 'vendor'] },
  { to: '/forecasting', label: 'Demand Forecasting', icon: ChartPieIcon, roles: ['vendor'] },
  { to: '/alerts', label: 'Alerts', icon: ExclamationTriangleIcon },
  { to: '/billing', label: 'Billing', icon: BanknotesIcon, roles: ['hospital-admin'] },
  { to: '/todos', label: 'Todos', icon: CheckCircleIcon },
  { to: '/reports', label: 'Reports', icon: ChartBarIcon },
];

const roleVisibility: Partial<Record<Role, string[]>> = {
  vendor: ['/reports', '/billing', '/inventory', '/alerts', '/todos'],
  'central-authority': ['/billing', '/forecasting', '/alerts', '/todos'],
  'hospital-admin': ['/forecasting'],
};

export const Sidebar: React.FC<Props> = ({ role }) => {
  return (
    <aside className="w-60 bg-white border-r border-slate-200 px-4 py-6">
      <div className="text-sm font-semibold text-slate-500 mb-4">Navigation</div>
      <nav className="flex flex-col gap-2">
        {baseLinks
          .filter(link => !(roleVisibility[role]?.includes(link.to)))
          .map(link => (
            <NavLink
              key={link.to}
              to={link.to}
              className={({ isActive }) =>
                `flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold transition ${
                  isActive ? 'bg-brand.light text-brand.primary' : 'text-slate-700 hover:bg-slate-100'
                }`
              }
            >
              <link.icon className="w-5 h-5" />
              {link.label}
            </NavLink>
          ))}
      </nav>
    </aside>
  );
};
