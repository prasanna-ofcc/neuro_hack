import { useEffect, useState } from 'react';
import { supabase } from '../supabaseClient';
import { useDashboardStore } from '../store/useDashboardStore';

interface Drug {
  id: string;
  name: string;
  safety_stock: number;
  daily_use_avg: number;
}

interface HospitalStock {
  id: string;
  hospital_id: string;
  drug_id: string;
  quantity: number;
  batch_expiry: string;
}

interface Hospital {
  id: string;
  name: string;
  region: string;
}

export const Inventory: React.FC = () => {
  const { hospitalId } = useDashboardStore();
  const [stocks, setStocks] = useState<(HospitalStock & { drugName?: string; hospitalName?: string })[]>([]);
  const [drugs, setDrugs] = useState<Drug[]>([]);
  const [hospitals, setHospitals] = useState<Hospital[]>([]);
  const [loading, setLoading] = useState(true);
  const [updateForm, setUpdateForm] = useState({ stockId: '', quantity: 0 });

  useEffect(() => {
    async function fetchData() {
      try {
        const [drugsRes, hospitalsRes] = await Promise.all([
          supabase.from('drugs').select(),
          supabase.from('hospitals').select(),
        ]);

        const stockQuery = supabase.from('hospital_stocks').select();
        if (hospitalId) stockQuery.eq('hospital_id', hospitalId);
        const stocksRes = await stockQuery;

        setDrugs((drugsRes.data as Drug[]) || []);
        setHospitals((hospitalsRes.data as Hospital[]) || []);

        const enrichedStocks = ((stocksRes.data as HospitalStock[]) || []).map(stock => ({
          ...stock,
          drugName: drugsRes.data?.find((d: any) => d.id === stock.drug_id)?.name,
          hospitalName: hospitalsRes.data?.find((h: any) => h.id === stock.hospital_id)?.name,
        }));
        setStocks(enrichedStocks);
      } catch (err) {
        console.error('Error fetching data:', err);
      } finally {
        setLoading(false);
      }
    }

    if (hospitalId) {
      setLoading(true);
      fetchData();
    }
  }, [hospitalId]);

  const handleUpdateStock = async (stockId: string, newQty: number) => {
    try {
      const { error } = await supabase
        .from('hospital_stocks')
        .update({ quantity: newQty })
        .eq('id', stockId);

      if (error) throw error;

      setStocks(stocks.map(s => (s.id === stockId ? { ...s, quantity: newQty } : s)));
      setUpdateForm({ stockId: '', quantity: 0 });
      alert('Stock updated!');
    } catch (err) {
      console.error('Error updating stock:', err);
    }
  };

  if (!hospitalId) return <div className="card p-4">Please select a hospital to view inventory.</div>;
  if (loading) return <div className="card p-4">Loading inventory...</div>;

  return (
    <div className="space-y-6">
      <div className="card p-4">
        <h2 className="text-lg font-semibold text-slate-900 mb-4">Hospital Inventory from Supabase</h2>
        <table className="w-full text-sm">
          <thead className="text-left text-slate-500 border-b border-slate-200">
            <tr>
              <th className="py-2">Hospital</th>
              <th>Drug</th>
              <th>Quantity</th>
              <th>Expiry</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            {stocks.map(stock => (
              <tr key={stock.id} className="border-t border-slate-100">
                <td className="py-2">{stock.hospitalName}</td>
                <td>{stock.drugName}</td>
                <td className="font-semibold">{stock.quantity}</td>
                <td>{stock.batch_expiry}</td>
                <td>
                  <button
                    onClick={() => setUpdateForm({ stockId: stock.id, quantity: stock.quantity })}
                    className="text-sm bg-blue-500 text-white px-2 py-1 rounded hover:bg-blue-600"
                  >
                    Edit
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {updateForm.stockId && (
        <div className="card p-4 bg-blue-50 border-2 border-blue-200">
          <h3 className="font-semibold mb-3">Update Stock Quantity</h3>
          <div className="flex gap-2">
            <input
              type="number"
              value={updateForm.quantity}
              onChange={e => setUpdateForm({ ...updateForm, quantity: Number(e.target.value) })}
              className="flex-1 px-3 py-2 border border-slate-300 rounded"
              placeholder="New quantity"
            />
            <button
              onClick={() => handleUpdateStock(updateForm.stockId, updateForm.quantity)}
              className="bg-green-600 text-white px-4 py-2 rounded hover:bg-green-700"
            >
              Save
            </button>
            <button
              onClick={() => setUpdateForm({ stockId: '', quantity: 0 })}
              className="bg-slate-400 text-white px-4 py-2 rounded hover:bg-slate-500"
            >
              Cancel
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
