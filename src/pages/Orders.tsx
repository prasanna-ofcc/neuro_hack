import { useEffect, useMemo, useState } from 'react';
import { supabase } from '../supabaseClient';
import { useDashboardStore } from '../store/useDashboardStore';

interface DrugOrder {
  id: string;
  hospital_id: string;
  vendor_id: string;
  drug_id: string;
  quantity: number;
  status: 'pending' | 'confirmed' | 'rejected';
  created_at: string;
  confirmed_at?: string | null;
  notes?: string | null;
  drug?: { name: string };
  hospital?: { name: string };
  vendor?: { name: string };
}

interface Drug {
  id: string;
  name: string;
}

interface Vendor {
  id: string;
  name: string;
}

export default function Orders() {
  const { role, hospitalId, vendorId } = useDashboardStore();
  const [orders, setOrders] = useState<DrugOrder[]>([]);
  const [drugs, setDrugs] = useState<Drug[]>([]);
  const [vendors, setVendors] = useState<Vendor[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [newOrder, setNewOrder] = useState({ drugId: '', vendorId: '', quantity: 0, notes: '' });

  const isHospital = role === 'hospital-admin';
  const isVendor = role === 'vendor';

  const canView = isHospital ? !!hospitalId : isVendor ? !!vendorId : true;

  useEffect(() => {
    if (!canView) return;
    const load = async () => {
      setLoading(true);
      setError('');
      try {
        const [drugsRes, vendorsRes] = await Promise.all([
          supabase.from('drugs').select('id,name'),
          supabase.from('vendors').select('id,name'),
        ]);
        setDrugs(drugsRes.data || []);
        setVendors(vendorsRes.data || []);
        await fetchOrders();
      } catch (err: any) {
        console.error(err);
        setError('Failed to load orders.');
      } finally {
        setLoading(false);
      }
    };
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hospitalId, vendorId, role]);

  const fetchOrders = async () => {
    let query = supabase
      .from('drug_orders')
      .select('*, drugs:drug_id(name), hospitals:hospital_id(name), vendors:vendor_id(name)')
      .order('created_at', { ascending: false });

    if (isHospital && hospitalId) query = query.eq('hospital_id', hospitalId);
    if (isVendor && vendorId) query = query.eq('vendor_id', vendorId);

    const { data, error: qError } = await query;
    if (qError) {
      console.error(qError);
      setError('Unable to fetch orders');
      return;
    }
    setOrders(data || []);
  };

  const placeOrder = async () => {
    if (!hospitalId) {
      setError('Select a hospital first.');
      return;
    }
    if (!newOrder.drugId || !newOrder.vendorId || newOrder.quantity <= 0) {
      setError('Fill all order fields.');
      return;
    }
    setLoading(true);
    setError('');
    try {
      const { error } = await supabase.from('drug_orders').insert({
        hospital_id: hospitalId,
        vendor_id: newOrder.vendorId,
        drug_id: newOrder.drugId,
        quantity: newOrder.quantity,
        status: 'pending',
        notes: newOrder.notes || null,
      });
      if (error) throw error;
      setNewOrder({ drugId: '', vendorId: '', quantity: 0, notes: '' });
      await fetchOrders();
    } catch (err: any) {
      console.error(err);
      setError('Failed to place order');
    } finally {
      setLoading(false);
    }
  };

  const confirmOrder = async (order: DrugOrder) => {
    setLoading(true);
    setError('');
    try {
      const { error } = await supabase
        .from('drug_orders')
        .update({ status: 'confirmed', confirmed_at: new Date().toISOString() })
        .eq('id', order.id);
      if (error) throw error;

      // Update hospital stock
      const { data: stock } = await supabase
        .from('hospital_stocks')
        .select('*')
        .eq('hospital_id', order.hospital_id)
        .eq('drug_id', order.drug_id)
        .maybeSingle();

      if (stock) {
        await supabase
          .from('hospital_stocks')
          .update({ quantity: (stock.quantity || 0) + order.quantity })
          .eq('id', stock.id);
      } else {
        const futureDate = new Date();
        futureDate.setDate(futureDate.getDate() + 365);
        await supabase.from('hospital_stocks').insert({
          hospital_id: order.hospital_id,
          drug_id: order.drug_id,
          quantity: order.quantity,
          batch_expiry: futureDate.toISOString().slice(0, 10),
        });
      }

      await fetchOrders();
    } catch (err: any) {
      console.error(err);
      setError('Failed to confirm order');
    } finally {
      setLoading(false);
    }
  };

  const displayOrders = useMemo(() => orders, [orders]);

  if (!canView) return <div className="card p-4">Please log in with a hospital or vendor account.</div>;

  return (
    <div className="space-y-6">
      {error && <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-2 rounded">{error}</div>}

      {isHospital && (
        <div className="card p-4">
          <h2 className="text-lg font-semibold mb-3">Request Drug Order</h2>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
            <select
              value={newOrder.drugId}
              onChange={e => setNewOrder({ ...newOrder, drugId: e.target.value })}
              className="border border-slate-300 rounded px-3 py-2"
            >
              <option value="">Select drug</option>
              {drugs.map(d => (
                <option key={d.id} value={d.id}>{d.name}</option>
              ))}
            </select>
            <select
              value={newOrder.vendorId}
              onChange={e => setNewOrder({ ...newOrder, vendorId: e.target.value })}
              className="border border-slate-300 rounded px-3 py-2"
            >
              <option value="">Select vendor</option>
              {vendors.map(v => (
                <option key={v.id} value={v.id}>{v.name}</option>
              ))}
            </select>
            <input
              type="number"
              min={1}
              value={newOrder.quantity}
              onChange={e => setNewOrder({ ...newOrder, quantity: Number(e.target.value) })}
              className="border border-slate-300 rounded px-3 py-2"
              placeholder="Quantity"
            />
            <button
              onClick={placeOrder}
              disabled={loading}
              className="bg-blue-600 text-white rounded px-4 py-2 hover:bg-blue-700 disabled:opacity-50"
            >
              {loading ? 'Submitting...' : 'Submit Order'}
            </button>
          </div>
        </div>
      )}

      <div className="card p-4">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-lg font-semibold">Orders</h2>
          <button onClick={fetchOrders} className="text-sm text-blue-600 hover:underline">Refresh</button>
        </div>
        {loading ? (
          <div>Loading orders...</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="text-left text-slate-500 border-b border-slate-200">
                <tr>
                  <th className="py-2">Hospital</th>
                  <th>Vendor</th>
                  <th>Drug</th>
                  <th>Qty</th>
                  <th>Status</th>
                  <th>Requested</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {displayOrders.map(order => (
                  <tr key={order.id} className="border-t border-slate-100">
                    <td className="py-2">{order.hospital?.name || order.hospital_id}</td>
                    <td>{order.vendor?.name || order.vendor_id}</td>
                    <td>{order.drugs?.name || order.drug?.name || order.drug_id}</td>
                    <td>{order.quantity}</td>
                    <td className="capitalize">{order.status}</td>
                    <td>{new Date(order.created_at).toLocaleString()}</td>
                    <td>
                      {isVendor && order.status === 'pending' ? (
                        <button
                          onClick={() => confirmOrder(order)}
                          className="text-sm bg-green-600 text-white px-3 py-1 rounded hover:bg-green-700"
                        >
                          Confirm & Update Stock
                        </button>
                      ) : (
                        <span className="text-slate-500 text-sm">-</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
