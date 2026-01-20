import { useMemo, useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { AlertList } from '../components/AlertList';
import { ChartCard } from '../components/ChartCard';
import { KPICard } from '../components/KPICard';
import { useDashboardStore } from '../store/useDashboardStore';
import { Role } from '../types';
import { LiveDashboard } from './LiveDashboard';

const shortageDays = (quantity: number, dailyUse: number) => Math.ceil(quantity / Math.max(1, dailyUse));

export const Dashboard: React.FC = () => {
  const store = useDashboardStore();
  const [consumptionForm, setConsumptionForm] = useState({ drugId: 'd1', quantity: 20 });
  const alerts = store.computeAlerts();

  if (!store.role) return null;

  // Hospital Admin gets live database dashboard
  if (store.role === 'hospital-admin') {
    return <LiveDashboard />;
  }

  const renderByRole: Record<Role, JSX.Element> = {
    'hospital-admin': <LiveDashboard />, 
    'procurement-officer': <ProcurementView store={store} alerts={alerts} />, 
    vendor: <VendorView store={store} alerts={alerts} />, 
    'central-authority': <CentralView store={store} alerts={alerts} />, 
  };

  return <>{renderByRole[store.role]}</>;
};

type Store = ReturnType<typeof useDashboardStore>;

interface HospitalViewProps {
  store: Store;
  alerts: ReturnType<Store['computeAlerts']>;
  form: { drugId: string; quantity: number };
  setForm: React.Dispatch<React.SetStateAction<{ drugId: string; quantity: number }>>;
}

const HospitalView: React.FC<HospitalViewProps> = ({ store, alerts, form, setForm }) => {
  const hospitalId = store.hospitals[0]?.id;
  const stockEntries = store.hospitalStocks.filter((s: any) => s.hospitalId === hospitalId);
  const totalStock = stockEntries.reduce((sum: number, s: any) => sum + s.quantity, 0);
  const hospitalAlerts = alerts.filter((a: any) => a.message.includes(store.hospitals[0]?.name || ''));
  const shortageRisks = hospitalAlerts.filter((a: any) => a.type === 'shortage').length;
  const expiryRisks = hospitalAlerts.filter((a: any) => a.type === 'expiry').length;

  const consumptionTrend = useMemo(() => {
    const filtered = store.consumptionLogs.filter((log: any) => log.hospitalId === hospitalId);
    return filtered.map((log: any) => ({ date: log.date.slice(5), qty: log.quantity, drug: log.drugId }));
  }, [store.consumptionLogs, hospitalId]);

  const stockVsUse = stockEntries.map((entry: any) => {
    const drug = store.drugs.find((d: any) => d.id === entry.drugId);
    return { name: drug?.name ?? entry.drugId, stock: entry.quantity, dailyUse: drug?.dailyUseAvg ?? 0 };
  });

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-4 gap-4">
        <KPICard label="Current stock" value={`${totalStock} units`} accent="blue" />
        <KPICard label="Shortage risks" value={shortageRisks} accent={shortageRisks > 0 ? 'amber' : 'green'} helper="Based on days-to-zero" />
        <KPICard label="Expiry risks" value={expiryRisks} accent={expiryRisks > 0 ? 'amber' : 'green'} helper="< 20 days" />
        <KPICard label="Active alerts" value={alerts.length} accent={alerts.length > 0 ? 'amber' : 'green'} />
      </div>

      <div className="grid grid-cols-2 gap-4">
        <ChartCard title="Consumption trend" subtitle="Last logged events">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={consumptionTrend}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis dataKey="date" tick={{ fontSize: 12 }} />
              <YAxis tick={{ fontSize: 12 }} />
              <Tooltip />
              <Line type="monotone" dataKey="qty" stroke="#0F8EC7" strokeWidth={2} />
            </LineChart>
          </ResponsiveContainer>
        </ChartCard>
        <ChartCard title="Stock vs usage" subtitle="Compare inventory to daily burn">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={stockVsUse}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis dataKey="name" tick={{ fontSize: 12 }} />
              <YAxis tick={{ fontSize: 12 }} />
              <Tooltip />
              <Legend />
              <Bar dataKey="stock" fill="#0F8EC7" name="Stock" radius={[6, 6, 0, 0]} />
              <Bar dataKey="dailyUse" fill="#0AA699" name="Daily use" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>
      </div>

      <div className="grid grid-cols-3 gap-4">
        <div className="col-span-2 card p-4">
          <div className="flex items-center justify-between mb-3">
            <div>
              <p className="text-sm font-semibold text-slate-900">Shortage prediction</p>
              <p className="text-xs text-slate-500">Based on current stock and daily usage</p>
            </div>
          </div>
          <table className="w-full text-sm">
            <thead className="text-left text-slate-500">
              <tr>
                <th className="py-2">Drug</th>
                <th>Stock</th>
                <th>Daily use</th>
                <th>Days left</th>
              </tr>
            </thead>
            <tbody>
              {stockEntries.map((entry: any) => {
                const drug = store.drugs.find((d: any) => d.id === entry.drugId);
                const days = shortageDays(entry.quantity, drug?.dailyUseAvg ?? 1);
                return (
                  <tr key={entry.drugId} className="border-t border-slate-100">
                    <td className="py-2">{drug?.name}</td>
                    <td>{entry.quantity}</td>
                    <td>{drug?.dailyUseAvg}</td>
                    <td className={days <= 5 ? 'text-red-600 font-semibold' : 'text-slate-700'}>{days} days</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <div className="card p-4">
          <p className="text-sm font-semibold text-slate-900 mb-3">Log consumption</p>
          <div className="space-y-3">
            <select
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
              value={form.drugId}
              onChange={e => setForm({ ...form, drugId: e.target.value })}
            >
              {store.drugs.map((d: any) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
            </select>
            <input
              type="number"
              min={1}
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
              value={form.quantity}
              onChange={e => setForm({ ...form, quantity: Number(e.target.value) })}
            />
            <button
              className="w-full rounded-lg bg-brand.primary py-2 text-sm font-semibold text-white hover:bg-sky-600"
              onClick={() => store.logConsumption(hospitalId, form.drugId, form.quantity)}
            >
              Log consumption
            </button>
          </div>
        </div>
      </div>

      <AlertList alerts={hospitalAlerts} />
    </div>
  );
};

const ProcurementView: React.FC<{ store: Store; alerts: ReturnType<Store['computeAlerts']> }> = ({ store, alerts }) => {
  const pending = store.purchaseOrders.filter((o: any) => o.status === 'pending' || o.status === 'recommended');
  const vendorIssues = alerts.filter((a: any) => a.type === 'vendor').length;
  const highRisk = alerts.filter((a: any) => a.type === 'shortage').length;
  const recommended = pending.find((o: any) => o.status === 'recommended') ?? pending[0];

  const vendorPerformance = store.vendors.map((v: any) => ({
    name: v.name,
    onTime: Math.round(v.onTimeRate * 100),
    reliability: Math.round(v.reliabilityScore * 100),
  }));

  const inventoryHealth = store.hospitalStocks.map((s: any) => {
    const drug = store.drugs.find((d: any) => d.id === s.drugId);
    return {
      label: `${store.hospitals.find((h: any) => h.id === s.hospitalId)?.name} - ${drug?.name}`,
      days: shortageDays(s.quantity, drug?.dailyUseAvg ?? 1),
    };
  });

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-4 gap-4">
        <KPICard label="Pending reorders" value={pending.length} accent={pending.length ? 'amber' : 'green'} />
        <KPICard label="High-risk drugs" value={highRisk} accent={highRisk ? 'red' : 'green'} />
        <KPICard label="Vendor risk signals" value={vendorIssues} accent={vendorIssues ? 'amber' : 'green'} />
        <KPICard label="Active alerts" value={alerts.length} accent={alerts.length ? 'amber' : 'green'} />
      </div>

      {recommended && (
        <div className="card p-4 flex items-center justify-between">
          <div>
            <p className="text-sm font-semibold text-slate-900">Recommended reorder</p>
            <p className="text-sm text-slate-600">
              {recommended?.quantity} units of {store.drugs.find((d: any) => d.id === recommended?.drugId)?.name} from{' '}
              {store.vendors.find((v: any) => v.id === recommended?.vendorId)?.name} ({recommended?.urgency} urgency)
            </p>
          </div>
          <div className="flex gap-2">
            <button
              className="rounded-lg bg-brand.primary px-4 py-2 text-sm font-semibold text-white hover:bg-sky-600"
              onClick={() => store.approveReorder(recommended.id)}
            >
              Approve reorder
            </button>
            <button className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 hover:border-brand.primary/60">
              View vendor performance
            </button>
          </div>
        </div>
      )}

      <div className="grid grid-cols-2 gap-4">
        <ChartCard title="Inventory runway" subtitle="Days until shortage">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={inventoryHealth}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis dataKey="label" tick={{ fontSize: 10 }} interval={0} angle={-25} textAnchor="end" height={80} />
              <YAxis />
              <Tooltip />
              <Bar dataKey="days" fill="#0F8EC7" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>
        <ChartCard title="Vendor performance">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={vendorPerformance}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis dataKey="name" tick={{ fontSize: 12 }} />
              <YAxis domain={[0, 100]} />
              <Tooltip />
              <Legend />
              <Line type="monotone" dataKey="onTime" stroke="#0AA699" name="On-time %" />
              <Line type="monotone" dataKey="reliability" stroke="#0F8EC7" name="Reliability %" />
            </LineChart>
          </ResponsiveContainer>
        </ChartCard>
      </div>

      <AlertList alerts={alerts} />
    </div>
  );
};

const VendorView: React.FC<{ store: Store; alerts: ReturnType<Store['computeAlerts']> }> = ({ store, alerts }) => {
  const vendorId = store.vendors[0]?.id;
  const vendorOrders = store.purchaseOrders.filter((o: any) => o.vendorId === vendorId);
  const delivered = vendorOrders.filter((o: any) => o.status === 'delivered').length;

  const reliability = store.vendors.find((v: any) => v.id === vendorId)?.reliabilityScore ?? 0;
  const onTime = store.vendors.find((v: any) => v.id === vendorId)?.onTimeRate ?? 0;

  const statusOptions: Array<{ label: string; value: 'delivered' | 'delayed' | 'shipped' }> = [
    { label: 'Mark delivered', value: 'delivered' },
    { label: 'Mark delayed', value: 'delayed' },
    { label: 'Mark shipped', value: 'shipped' },
  ];

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-4 gap-4">
        <KPICard label="Orders received" value={vendorOrders.length} accent="blue" />
        <KPICard label="Delivered" value={delivered} accent="green" />
        <KPICard label="On-time rate" value={`${Math.round(onTime * 100)}%`} accent={onTime >= 0.85 ? 'green' : 'amber'} />
        <KPICard label="Reliability score" value={`${Math.round(reliability * 100)}%`} accent={reliability >= 0.85 ? 'green' : 'amber'} />
      </div>

      <div className="card p-4">
        <div className="flex items-center justify-between mb-3">
          <div>
            <p className="text-sm font-semibold text-slate-900">Orders and delivery status</p>
            <p className="text-xs text-slate-500">Updating status adjusts reliability automatically</p>
          </div>
        </div>
        <table className="w-full text-sm">
          <thead className="text-left text-slate-500">
            <tr>
              <th className="py-2">Order</th>
              <th>Drug</th>
              <th>Hospital</th>
              <th>Status</th>
              <th>ETA</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            {vendorOrders.map((order: any) => (
              <tr key={order.id} className="border-t border-slate-100">
                <td className="py-2 font-semibold text-slate-800">{order.id}</td>
                <td>{store.drugs.find((d: any) => d.id === order.drugId)?.name}</td>
                <td>{store.hospitals.find((h: any) => h.id === order.hospitalId)?.name}</td>
                <td className="capitalize">{order.status}</td>
                <td>{order.etaDays} days</td>
                <td>
                  <select
                    className="rounded-lg border border-slate-200 px-2 py-1 text-sm"
                    value={order.status}
                    onChange={e => store.updateShipmentStatus(order.id, e.target.value as any)}
                  >
                    {statusOptions.map(opt => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <AlertList alerts={alerts.filter((a: any) => a.type === 'vendor')} />
    </div>
  );
};

const CentralView: React.FC<{ store: Store; alerts: ReturnType<Store['computeAlerts']> }> = ({ store, alerts }) => {
  const totalStock = store.hospitalStocks.reduce((sum: number, s: any) => sum + s.quantity, 0);
  const shortage = alerts.filter((a: any) => a.type === 'shortage').length;
  const expiry = alerts.filter((a: any) => a.type === 'expiry').length;
  const vendorRisk = alerts.filter((a: any) => a.type === 'vendor').length;

  const stockByHospital = store.hospitals.map((hospital: any) => {
    const total = store.hospitalStocks
      .filter((s: any) => s.hospitalId === hospital.id)
      .reduce((sum: number, s: any) => sum + s.quantity, 0);
    return { name: hospital.name, total };
  });

  const riskStatus = store.hospitalStocks.map(s => {
    const drug = store.drugs.find(d => d.id === s.drugId);
    const days = shortageDays(s.quantity, drug?.dailyUseAvg ?? 1);
    return {
      hospital: store.hospitals.find(h => h.id === s.hospitalId)?.name ?? 'Hospital',
      drug: drug?.name ?? s.drugId,
      days,
      expiry: s.batchExpiry,
    };
  });

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-4 gap-4">
        <KPICard label="Total stock" value={`${totalStock} units`} accent="blue" />
        <KPICard label="System shortages" value={shortage} accent={shortage ? 'red' : 'green'} />
        <KPICard label="Expiry risks" value={expiry} accent={expiry ? 'amber' : 'green'} />
        <KPICard label="Vendor risk" value={vendorRisk} accent={vendorRisk ? 'amber' : 'green'} />
      </div>

      <div className="grid grid-cols-2 gap-4">
        <ChartCard title="Hospital stock health">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={stockByHospital}>
              <defs>
                <linearGradient id="colorStock" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#0F8EC7" stopOpacity={0.6} />
                  <stop offset="95%" stopColor="#0F8EC7" stopOpacity={0.05} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis dataKey="name" tick={{ fontSize: 12 }} />
              <YAxis />
              <Tooltip />
              <Area type="monotone" dataKey="total" stroke="#0F8EC7" fill="url(#colorStock)" />
            </AreaChart>
          </ResponsiveContainer>
        </ChartCard>
        <ChartCard title="Risk radar" subtitle="Shortage days remaining">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={riskStatus}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis dataKey="drug" tick={{ fontSize: 10 }} />
              <YAxis />
              <Tooltip />
              <Bar dataKey="days" fill="#F97316" name="Days remaining" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>
      </div>

      <div className="card p-4">
        <p className="text-sm font-semibold text-slate-900 mb-3">Heatmap</p>
        <div className="grid grid-cols-3 gap-3 text-sm">
          {riskStatus.map(item => (
            <div key={`${item.hospital}-${item.drug}`} className={`rounded-lg border px-3 py-2 ${item.days <= 3 ? 'bg-red-50 border-red-200 text-red-700' : item.days <= 7 ? 'bg-amber-50 border-amber-200 text-amber-700' : 'bg-emerald-50 border-emerald-200 text-emerald-700'}`}>
              <p className="font-semibold">{item.hospital}</p>
              <p>{item.drug}</p>
              <p>{item.days} days remaining</p>
              <p className="text-xs text-slate-600">Expiry {item.expiry}</p>
            </div>
          ))}
        </div>
      </div>

      <AlertList alerts={alerts} />
    </div>
  );
};
