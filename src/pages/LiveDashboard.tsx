import { useEffect, useState } from 'react';
import { supabase } from '../supabaseClient';
import { KPICard } from '../components/KPICard';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

export const LiveDashboard: React.FC = () => {
  const [stocks, setStocks] = useState<any[]>([]);
  const [drugs, setDrugs] = useState<any[]>([]);
  const [hospitals, setHospitals] = useState<any[]>([]);
  const [bills, setBills] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchLiveData();
  }, []);

  const fetchLiveData = async () => {
    try {
      const [stocksRes, drugsRes, hospitalsRes, billsRes] = await Promise.all([
        supabase.from('hospital_stocks').select(),
        supabase.from('drugs').select(),
        supabase.from('hospitals').select(),
        supabase.from('hospital_bills').select().order('bill_date', { ascending: false }).limit(10),
      ]);

      setStocks(stocksRes.data || []);
      setDrugs(drugsRes.data || []);
      setHospitals(hospitalsRes.data || []);
      setBills(billsRes.data || []);
    } catch (err) {
      console.error('Error fetching live data:', err);
    } finally {
      setLoading(false);
    }
  };

  if (loading) return <div className="card p-4">Loading live dashboard...</div>;

  const totalStock = stocks.reduce((sum, s) => sum + s.quantity, 0);
  const shortageRisks = stocks.filter(s => {
    const drug = drugs.find(d => d.id === s.drug_id);
    return drug && s.quantity < drug.safety_stock;
  }).length;

  const expiryRisks = stocks.filter(s => {
    const days = Math.ceil((new Date(s.batch_expiry).getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24));
    return days <= 20 && days > 0;
  }).length;

  const todayRevenue = bills
    .filter(b => b.bill_date.slice(0, 10) === new Date().toISOString().slice(0, 10))
    .reduce((sum, b) => sum + Number(b.total_amount), 0);

  const stockByDrug = drugs.map(drug => {
    const total = stocks
      .filter(s => s.drug_id === drug.id)
      .reduce((sum, s) => sum + s.quantity, 0);
    return { name: drug.name, stock: total };
  });

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-4 gap-4">
        <KPICard label="Total Stock" value={`${totalStock} units`} accent="blue" />
        <KPICard label="Shortage Risks" value={shortageRisks} accent={shortageRisks > 0 ? 'red' : 'green'} />
        <KPICard label="Expiry Risks" value={expiryRisks} accent={expiryRisks > 0 ? 'amber' : 'green'} />
        <KPICard label="Today's Revenue" value={`$${todayRevenue.toFixed(2)}`} accent="green" />
      </div>

      <div className="card p-4">
        <h3 className="font-semibold mb-3">Stock by Drug (Live)</h3>
        <ResponsiveContainer width="100%" height={300}>
          <BarChart data={stockByDrug}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="name" />
            <YAxis />
            <Tooltip />
            <Bar dataKey="stock" fill="#3b82f6" />
          </BarChart>
        </ResponsiveContainer>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="card p-4">
          <h3 className="font-semibold mb-3">Recent Transactions</h3>
          <div className="space-y-2">
            {bills.slice(0, 5).map(bill => {
              const drug = drugs.find(d => d.id === bill.drug_id);
              return (
                <div key={bill.id} className="flex justify-between text-sm border-b border-slate-100 pb-2">
                  <div>
                    <p className="font-semibold">{bill.patient_name}</p>
                    <p className="text-slate-500">{drug?.name} x{bill.quantity}</p>
                  </div>
                  <p className="font-semibold text-green-600">${Number(bill.total_amount).toFixed(2)}</p>
                </div>
              );
            })}
          </div>
        </div>

        <div className="card p-4">
          <h3 className="font-semibold mb-3">Low Stock Alerts</h3>
          <div className="space-y-2">
            {stocks
              .filter(s => {
                const drug = drugs.find(d => d.id === s.drug_id);
                return drug && s.quantity < drug.safety_stock;
              })
              .slice(0, 5)
              .map(stock => {
                const drug = drugs.find(d => d.id === stock.drug_id);
                const hospital = hospitals.find(h => h.id === stock.hospital_id);
                return (
                  <div key={stock.id} className="flex justify-between text-sm border-b border-slate-100 pb-2">
                    <div>
                      <p className="font-semibold text-red-600">{drug?.name}</p>
                      <p className="text-slate-500">{hospital?.name}</p>
                    </div>
                    <p className="font-semibold">{stock.quantity} units</p>
                  </div>
                );
              })}
          </div>
        </div>
      </div>
    </div>
  );
};
