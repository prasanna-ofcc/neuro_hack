import { useEffect, useState } from 'react';
import { supabase } from '../supabaseClient';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';

interface ConsumptionLog {
  date: string;
  drug_id: string;
  quantity: number;
}

export const VendorForecasting: React.FC = () => {
  const [consumptionData, setConsumptionData] = useState<ConsumptionLog[]>([]);
  const [drugs, setDrugs] = useState<any[]>([]);
  const [selectedDrug, setSelectedDrug] = useState('d1');
  const [forecast, setForecast] = useState<{ date: string; predicted: number }[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchData();
  }, []);

  useEffect(() => {
    if (consumptionData.length > 0 && selectedDrug) {
      runForecast();
    }
  }, [selectedDrug, consumptionData]);

  const fetchData = async () => {
    try {
      const [logsRes, drugsRes] = await Promise.all([
        supabase.from('consumption_logs').select().order('date', { ascending: true }),
        supabase.from('drugs').select(),
      ]);

      setConsumptionData(logsRes.data || []);
      setDrugs(drugsRes.data || []);
      setLoading(false);
    } catch (err) {
      console.error('Error fetching data:', err);
      setLoading(false);
    }
  };

  const runForecast = () => {
    // Filter data for selected drug
    const drugLogs = consumptionData.filter(log => log.drug_id === selectedDrug);
    
    if (drugLogs.length < 2) {
      setForecast([]);
      return;
    }

    // Simple linear regression: y = mx + b
    const n = drugLogs.length;
    const xValues = drugLogs.map((_, i) => i); // day index
    const yValues = drugLogs.map(log => log.quantity);

    const sumX = xValues.reduce((a, b) => a + b, 0);
    const sumY = yValues.reduce((a, b) => a + b, 0);
    const sumXY = xValues.reduce((sum, x, i) => sum + x * yValues[i], 0);
    const sumX2 = xValues.reduce((sum, x) => sum + x * x, 0);

    const slope = (n * sumXY - sumX * sumY) / (n * sumX2 - sumX * sumX);
    const intercept = (sumY - slope * sumX) / n;

    // Forecast next 7 days
    const lastDate = new Date(drugLogs[drugLogs.length - 1].date);
    const predictions = [];
    for (let i = 1; i <= 7; i++) {
      const nextDay = new Date(lastDate);
      nextDay.setDate(lastDate.getDate() + i);
      const predicted = Math.max(0, Math.round(slope * (n + i - 1) + intercept));
      predictions.push({
        date: nextDay.toISOString().slice(5, 10),
        predicted,
      });
    }

    setForecast(predictions);
  };

  if (loading) return <div className="card p-4">Loading forecasting data...</div>;

  const drugLogs = consumptionData.filter(log => log.drug_id === selectedDrug);
  const chartData = [
    ...drugLogs.map(log => ({ date: log.date.slice(5), actual: log.quantity, predicted: null })),
    ...forecast.map(f => ({ date: f.date, actual: null, predicted: f.predicted })),
  ];

  const totalForecast = forecast.reduce((sum, f) => sum + f.predicted, 0);
  const avgDaily = totalForecast / 7;

  return (
    <div className="space-y-6">
      <div className="card p-4">
        <h2 className="text-lg font-semibold text-slate-900 mb-2">Demand Forecasting (Linear Regression)</h2>
        <p className="text-sm text-slate-600 mb-4">
          Vendors do NOT see hospital inventory. Predictions are based on consumption trends only.
        </p>
        <div className="flex gap-3">
          <select
            value={selectedDrug}
            onChange={e => setSelectedDrug(e.target.value)}
            className="px-3 py-2 border border-slate-300 rounded"
          >
            {drugs.map(d => (
              <option key={d.id} value={d.id}>{d.name}</option>
            ))}
          </select>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-4">
        <div className="card p-4">
          <p className="text-sm text-slate-500">Historical Data Points</p>
          <p className="text-2xl font-semibold text-slate-900">{drugLogs.length}</p>
        </div>
        <div className="card p-4">
          <p className="text-sm text-slate-500">7-Day Forecast Total</p>
          <p className="text-2xl font-semibold text-blue-600">{totalForecast} units</p>
        </div>
        <div className="card p-4">
          <p className="text-sm text-slate-500">Avg Daily Demand</p>
          <p className="text-2xl font-semibold text-green-600">{avgDaily.toFixed(1)} units</p>
        </div>
      </div>

      <div className="card p-4">
        <h3 className="font-semibold mb-3">Consumption Trend & Forecast</h3>
        <ResponsiveContainer width="100%" height={300}>
          <LineChart data={chartData}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="date" />
            <YAxis />
            <Tooltip />
            <Legend />
            <Line type="monotone" dataKey="actual" stroke="#3b82f6" name="Actual Consumption" />
            <Line type="monotone" dataKey="predicted" stroke="#10b981" strokeDasharray="5 5" name="Predicted (Next 7 days)" />
          </LineChart>
        </ResponsiveContainer>
      </div>

      <div className="card p-4">
        <h3 className="font-semibold mb-3">Forecast Details</h3>
        <table className="w-full text-sm">
          <thead className="text-left text-slate-500 border-b border-slate-200">
            <tr>
              <th className="py-2">Date</th>
              <th>Predicted Demand (units)</th>
            </tr>
          </thead>
          <tbody>
            {forecast.map((f, i) => (
              <tr key={i} className="border-t border-slate-100">
                <td className="py-2">{f.date}</td>
                <td className="font-semibold text-green-600">{f.predicted}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};
