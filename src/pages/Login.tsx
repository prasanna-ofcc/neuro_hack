import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useDashboardStore } from '../store/useDashboardStore';
import { Role } from '../types';
import { supabase } from '../supabaseClient';

const roles: { value: Role; label: string; org: string }[] = [
  { value: 'hospital-admin', label: 'Hospital Admin', org: 'CityCare General' },
  { value: 'vendor', label: 'Vendor / Manufacturer', org: 'MediSupply Co.' },
  { value: 'central-authority', label: 'Blockchain Inspector', org: 'Drug Verification Authority' },
];

export const Login: React.FC = () => {
  const [step, setStep] = useState<'role' | 'credentials'>('role');
  const [selected, setSelected] = useState<Role>('hospital-admin');
  const [hospitalId, setHospitalId] = useState('');
  const [hospitals, setHospitals] = useState<{ id: string; name: string }[]>([]);
  const [credentials, setCredentials] = useState({ username: '', password: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const { setRole } = useDashboardStore();

  useEffect(() => {
    const loadHospitals = async () => {
      try {
        const { data } = await supabase.from('hospitals').select('id,name');
        if (data) setHospitals(data);
      } catch (err) {
        console.error('Failed to load hospitals', err);
      }
    };
    loadHospitals();
  }, []);

  const handleRoleSelect = () => {
    if (selected === 'hospital-admin' && !hospitalId) {
      setError('Please select a hospital');
      return;
    }
    setStep('credentials');
    setError('');
  };

  const handleSignIn = async () => {
    setError('');
    setLoading(true);
    
    try {
      const { data, error } = await supabase
        .from('user_credentials')
        .select()
        .eq('role', selected)
        .eq('username', credentials.username)
        .eq('password', credentials.password)
        .single();

      if (error || !data) {
        setError('Invalid username or password');
        setLoading(false);
        return;
      }

      const org = roles.find(r => r.value === selected)?.org ?? data.organization;
      const resolvedHospitalId = selected === 'hospital-admin' ? hospitalId || data.hospital_id || 'h1' : null;
      const resolvedVendorId = selected === 'vendor' ? 'v1' : null;
      setRole(selected, org, resolvedHospitalId, resolvedVendorId);
      navigate('/dashboard');
    } catch (err) {
      setError('Login failed. Check credentials or database connection.');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  if (step === 'role') {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 to-white p-4">
        <div className="card w-full max-w-md">
          <div className="p-8 space-y-6">
            <div>
              <p className="text-sm font-semibold text-blue-600 mb-1">Intelligent Drug Supply Chain</p>
              <h1 className="text-2xl font-bold text-slate-900">Select your role</h1>
            </div>
            <div className="space-y-2 max-h-64 overflow-y-auto">
              {roles.map(role => (
                <label key={role.value} className={`flex items-center gap-3 rounded-lg border px-4 py-3 cursor-pointer transition ${selected === role.value ? 'border-blue-500 bg-blue-50' : 'border-slate-200 hover:border-blue-300'}`}>
                  <input
                    type="radio"
                    name="role"
                    value={role.value}
                    checked={selected === role.value}
                    onChange={() => setSelected(role.value)}
                    className="h-4 w-4"
                  />
                  <div className="flex-1">
                    <p className="text-sm font-semibold text-slate-900">{role.label}</p>
                    <p className="text-xs text-slate-500">{role.org}</p>
                  </div>
                </label>
              ))}
            </div>
            {selected === 'hospital-admin' && (
              <div className="space-y-2">
                <label className="text-sm text-slate-700 font-medium">Select Hospital</label>
                <select
                  value={hospitalId}
                  onChange={e => setHospitalId(e.target.value)}
                  className="w-full border border-slate-300 rounded-lg px-3 py-2"
                >
                  <option value="">Choose hospital</option>
                  {hospitals.map(h => (
                    <option key={h.id} value={h.id}>{h.name}</option>
                  ))}
                </select>
              </div>
            )}
            <button
              onClick={handleRoleSelect}
              className="w-full rounded-lg bg-blue-600 py-3 px-4 text-white font-semibold hover:bg-blue-700 transition active:scale-95"
            >
              Continue
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 to-white p-4">
      <div className="card w-full max-w-md">
        <div className="p-8 space-y-6">
          <div>
            <p className="text-sm font-semibold text-blue-600 mb-1">{roles.find(r => r.value === selected)?.label}</p>
            <h1 className="text-2xl font-bold text-slate-900">Enter credentials</h1>
            <p className="text-sm text-slate-600 mt-2">Demo: username = {selected === 'hospital-admin' ? 'hospital1' : selected === 'vendor' ? 'vendor1' : 'inspector1'}, password = pass123</p>
          </div>
          {error && <div className="bg-red-50 border border-red-200 text-red-800 px-4 py-2 rounded text-sm">{error}</div>}
          <div className="space-y-3">
            <input
              type="text"
              placeholder="Username"
              value={credentials.username}
              onChange={e => setCredentials({ ...credentials, username: e.target.value })}
              className="w-full px-4 py-3 border border-slate-300 rounded-lg focus:outline-none focus:border-blue-500"
            />
            <input
              type="password"
              placeholder="Password"
              value={credentials.password}
              onChange={e => setCredentials({ ...credentials, password: e.target.value })}
              className="w-full px-4 py-3 border border-slate-300 rounded-lg focus:outline-none focus:border-blue-500"
            />
          </div>
          <div className="flex gap-3">
            <button
              onClick={() => { setStep('role'); setError(''); }}
              className="flex-1 rounded-lg bg-slate-300 py-3 px-4 text-slate-700 font-semibold hover:bg-slate-400 transition"
            >
              Back
            </button>
            <button
              onClick={handleSignIn}
              disabled={loading || !credentials.username || !credentials.password}
              className="flex-1 rounded-lg bg-blue-600 py-3 px-4 text-white font-semibold hover:bg-blue-700 transition active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? 'Signing in...' : 'Sign In'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
