import { Navigate, Route, Routes } from 'react-router-dom';
import { Layout } from './components/Layout';
import { Alerts } from './pages/Alerts';
import { Billing } from './pages/Billing';
import { Dashboard } from './pages/Dashboard';
import { Inventory } from './pages/Inventory';
import { Login } from './pages/Login';
import { Reports } from './pages/Reports';
import { Todos } from './pages/Todos';
import { VendorForecasting } from './pages/VendorForecasting';
import DrugProvenance from './pages/DrugProvenance';
import Orders from './pages/Orders';
import { useDashboardStore } from './store/useDashboardStore';

const ProtectedRoutes: React.FC = () => {
  const { role } = useDashboardStore();
  if (!role) return <Navigate to="/" replace />;
  return (
    <Layout>
      <Routes>
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/inventory" element={<Inventory />} />
        <Route path="/provenance" element={<DrugProvenance />} />
        <Route path="/orders" element={<Orders />} />
        <Route path="/forecasting" element={<VendorForecasting />} />
        <Route path="/alerts" element={<Alerts />} />
        <Route path="/billing" element={<Billing />} />
        <Route path="/reports" element={<Reports />} />
        <Route path="/todos" element={<Todos />} />
        <Route path="*" element={<Navigate to="/dashboard" replace />} />
      </Routes>
    </Layout>
  );
};

const App: React.FC = () => {
  const { role } = useDashboardStore();
  return (
    <Routes>
      <Route path="/" element={role ? <Navigate to="/dashboard" replace /> : <Login />} />
      <Route path="/*" element={<ProtectedRoutes />} />
    </Routes>
  );
};

export default App;
