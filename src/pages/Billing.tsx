import { useEffect, useState } from 'react';
import { supabase } from '../supabaseClient';
import { useDashboardStore } from '../store/useDashboardStore';

interface Bill {
  id: string;
  hospital_id: string;
  patient_name: string;
  patient_phone: string;
  drug_id: string;
  quantity: number;
  unit_price: number;
  total_amount: number;
  bill_date: string;
  status: string;
  drugName?: string;
}

export const Billing: React.FC = () => {
  const { hospitalId } = useDashboardStore();
  const [bills, setBills] = useState<Bill[]>([]);
  const [drugs, setDrugs] = useState<any[]>([]);
  const [stocks, setStocks] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [newBill, setNewBill] = useState({
    patientName: '',
    patientPhone: '',
    drugId: '',
    quantity: 0,
    unitPrice: 0,
  });

  useEffect(() => {
    if (hospitalId) {
      fetchData();
    }
  }, [hospitalId]);

  const fetchData = async () => {
    try {
      const [billsRes, drugsRes] = await Promise.all([
        supabase.from('hospital_bills').select().order('bill_date', { ascending: false }).eq('hospital_id', hospitalId || ''),
        supabase.from('drugs').select(),
      ]);

      const stocksRes = await supabase.from('hospital_stocks').select().eq('hospital_id', hospitalId || '');

      setDrugs(drugsRes.data || []);
      setStocks(stocksRes.data || []);
      const enriched = (billsRes.data || []).map((bill: any) => ({
        ...bill,
        drugName: drugsRes.data?.find((d: any) => d.id === bill.drug_id)?.name,
      }));
      setBills(enriched);
    } catch (err) {
      console.error('Error fetching bills:', err);
    } finally {
      setLoading(false);
    }
  };

  const createBill = async () => {
    if (!newBill.drugId || newBill.quantity <= 0 || newBill.unitPrice <= 0 || !newBill.patientName || !newBill.patientPhone) {
      alert('Please fill all fields');
      return;
    }

    // Check if sufficient stock
    const stock = stocks.find(s => s.drug_id === newBill.drugId);
    if (!stock || stock.quantity < newBill.quantity) {
      alert(`Insufficient stock! Available: ${stock?.quantity || 0} units`);
      return;
    }

    try {
      const { error } = await supabase.from('hospital_bills').insert({
        hospital_id: hospitalId,
        patient_name: newBill.patientName,
        patient_phone: newBill.patientPhone,
        drug_id: newBill.drugId,
        quantity: newBill.quantity,
        unit_price: newBill.unitPrice,
        total_amount: newBill.quantity * newBill.unitPrice,
        status: 'paid',
      });

      if (error) throw error;
      
      setNewBill({ patientName: '', patientPhone: '', drugId: '', quantity: 0, unitPrice: 0 });
      fetchData(); // Refresh data to show updated stock
      alert('Bill created! Stock updated automatically.');
    } catch (err) {
      console.error('Error creating bill:', err);
      alert('Failed to create bill');
    }
  };

  if (!hospitalId) return <div className="card p-4">Please select a hospital to view billing.</div>;
  if (loading) return <div className="card p-4">Loading billing...</div>;

  const totalToday = bills
    .filter(b => b.bill_date.slice(0, 10) === new Date().toISOString().slice(0, 10))
    .reduce((sum, b) => sum + Number(b.total_amount), 0);
  const totalPaid = bills.reduce((sum, b) => sum + Number(b.total_amount), 0);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-3 gap-4">
        <div className="card p-4">
          <p className="text-sm text-slate-500">Total Bills</p>
          <p className="text-2xl font-semibold text-slate-900">{bills.length}</p>
        </div>
        <div className="card p-4">
          <p className="text-sm text-slate-500">Today's Revenue</p>
          <p className="text-2xl font-semibold text-green-600">${totalToday.toFixed(2)}</p>
        </div>
        <div className="card p-4">
          <p className="text-sm text-slate-500">Total Revenue</p>
          <p className="text-2xl font-semibold text-blue-600">${totalPaid.toFixed(2)}</p>
        </div>
      </div>

      <div className="card p-4 bg-blue-50">
        <h3 className="font-semibold mb-3">New Bill - Patient Checkout</h3>
        <div className="grid grid-cols-2 gap-3 mb-3">
          <input
            type="text"
            placeholder="Patient Name"
            value={newBill.patientName}
            onChange={e => setNewBill({ ...newBill, patientName: e.target.value })}
            className="px-3 py-2 border border-slate-300 rounded"
          />
          <input
            type="text"
            placeholder="Phone Number"
            value={newBill.patientPhone}
            onChange={e => setNewBill({ ...newBill, patientPhone: e.target.value })}
            className="px-3 py-2 border border-slate-300 rounded"
          />
        </div>
        <div className="grid grid-cols-4 gap-3">
          <select
            value={newBill.drugId}
            onChange={e => {
              const drug = drugs.find(d => d.id === e.target.value);
              const stock = stocks.find(s => s.drug_id === e.target.value);
              setNewBill({ 
                ...newBill, 
                drugId: e.target.value,
                unitPrice: drug ? 5.5 : 0 // Default price, adjust as needed
              });
            }}
            className="px-3 py-2 border border-slate-300 rounded"
          >
            <option value="">Select Drug</option>
            {drugs.map(d => {
              const stock = stocks.find(s => s.drug_id === d.id);
              return (
                <option key={d.id} value={d.id}>
                  {d.name} (Stock: {stock?.quantity || 0})
                </option>
              );
            })}
          </select>
          <input
            type="number"
            placeholder="Quantity"
            value={newBill.quantity || ''}
            onChange={e => setNewBill({ ...newBill, quantity: Number(e.target.value) })}
            className="px-3 py-2 border border-slate-300 rounded"
          />
          <input
            type="number"
            step="0.01"
            placeholder="Unit Price ($)"
            value={newBill.unitPrice || ''}
            onChange={e => setNewBill({ ...newBill, unitPrice: Number(e.target.value) })}
            className="px-3 py-2 border border-slate-300 rounded"
          />
          <div>
            <button
              onClick={createBill}
              className="w-full bg-green-600 text-white px-4 py-2 rounded hover:bg-green-700 font-semibold"
            >
              Generate Bill ${(newBill.quantity * newBill.unitPrice).toFixed(2)}
            </button>
          </div>
        </div>
      </div>

      <div className="card p-4">
        <h3 className="font-semibold mb-3">Recent Bills</h3>
        <table className="w-full text-sm">
          <thead className="text-left text-slate-500 border-b border-slate-200">
            <tr>
              <th className="py-2">Date/Time</th>
              <th>Patient Name</th>
              <th>Phone</th>
              <th>Drug</th>
              <th>Qty</th>
              <th>Unit Price</th>
              <th>Total</th>
            </tr>
          </thead>
          <tbody>
            {bills.map(bill => (
              <tr key={bill.id} className="border-t border-slate-100">
                <td className="py-2">{new Date(bill.bill_date).toLocaleString()}</td>
                <td className="font-semibold">{bill.patient_name}</td>
                <td>{bill.patient_phone}</td>
                <td>{bill.drugName}</td>
                <td>{bill.quantity}</td>
                <td>${Number(bill.unit_price).toFixed(2)}</td>
                <td className="font-semibold text-green-600">${Number(bill.total_amount).toFixed(2)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};
