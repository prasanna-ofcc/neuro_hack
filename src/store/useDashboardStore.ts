import { create } from 'zustand';
import { AlertItem, ConsumptionLog, HospitalStock, OrderStatus, PurchaseOrder, Role, Vendor } from '../types';
import { baseAlerts, consumptionLogs as seedLogs, drugs as seedDrugs, hospitalStocks as seedStocks, hospitals as seedHospitals, purchaseOrders as seedOrders, vendors as seedVendors } from '../data/sampleData';

interface DashboardState {
  role: Role | null;
  hospitalId: string | null;
  vendorId: string | null;
  organization: string;
  hospitals: typeof seedHospitals;
  drugs: typeof seedDrugs;
  hospitalStocks: HospitalStock[];
  vendors: Vendor[];
  purchaseOrders: PurchaseOrder[];
  consumptionLogs: ConsumptionLog[];
  setRole: (role: Role | null, organization: string, hospitalId?: string | null, vendorId?: string | null) => void;
  logConsumption: (hospitalId: string, drugId: string, quantity: number) => void;
  approveReorder: (orderId: string) => void;
  updateShipmentStatus: (orderId: string, status: OrderStatus) => void;
  computeAlerts: () => AlertItem[];
}

const daysUntil = (dateStr: string) => {
  const today = new Date();
  const target = new Date(dateStr);
  const diff = target.getTime() - today.getTime();
  return Math.ceil(diff / (1000 * 60 * 60 * 24));
};

export const useDashboardStore = create<DashboardState>((set, get) => ({
  role: null,
  hospitalId: null,
  vendorId: null,
  organization: 'Network Health System',
  hospitals: seedHospitals,
  drugs: seedDrugs,
  hospitalStocks: seedStocks,
  vendors: seedVendors,
  purchaseOrders: seedOrders,
  consumptionLogs: seedLogs,
  setRole: (role, organization, hospitalId = null, vendorId = null) => set({ role, organization, hospitalId, vendorId }),
  logConsumption: (hospitalId, drugId, quantity) => {
    set(state => {
      const stocks = state.hospitalStocks.map(stock => {
        if (stock.hospitalId === hospitalId && stock.drugId === drugId) {
          const updatedQty = Math.max(0, stock.quantity - quantity);
          return { ...stock, quantity: updatedQty };
        }
        return stock;
      });

      const newLog: ConsumptionLog = {
        id: `c-${Date.now()}`,
        hospitalId,
        drugId,
        quantity,
        date: new Date().toISOString().slice(0, 10),
      };

      return {
        hospitalStocks: stocks,
        consumptionLogs: [...state.consumptionLogs, newLog],
      };
    });
  },
  approveReorder: orderId => {
    set(state => ({
      purchaseOrders: state.purchaseOrders.map(order =>
        order.id === orderId ? { ...order, status: 'approved' } : order,
      ),
    }));
  },
  updateShipmentStatus: (orderId, status) => {
    set(state => {
      let vendorId: string | null = null;
      const updatedOrders = state.purchaseOrders.map(order => {
        if (order.id === orderId) {
          vendorId = order.vendorId;
          return { ...order, status };
        }
        return order;
      });

      const updatedVendors = vendorId
        ? state.vendors.map(v => {
            if (v.id === vendorId && status === 'delayed') {
              const adjustedReliability = Math.max(0, v.reliabilityScore - 0.05);
              const adjustedOnTime = Math.max(0, v.onTimeRate - 0.08);
              return { ...v, reliabilityScore: adjustedReliability, onTimeRate: adjustedOnTime };
            }
            if (v.id === vendorId && status === 'delivered') {
              const adjustedReliability = Math.min(1, v.reliabilityScore + 0.02);
              const adjustedOnTime = Math.min(1, v.onTimeRate + 0.03);
              return { ...v, reliabilityScore: adjustedReliability, onTimeRate: adjustedOnTime };
            }
            return v;
          })
        : state.vendors;

      return { purchaseOrders: updatedOrders, vendors: updatedVendors };
    });
  },
  computeAlerts: () => {
    const state = get();
    const shortageAlerts: AlertItem[] = state.hospitalStocks
      .map(stock => {
        const drug = state.drugs.find(d => d.id === stock.drugId);
        if (!drug) return null;
        const daysLeft = Math.ceil(stock.quantity / Math.max(1, drug.dailyUseAvg));
        if (daysLeft <= 5) {
          const hospital = state.hospitals.find(h => h.id === stock.hospitalId);
          return {
            id: `short-${stock.hospitalId}-${stock.drugId}`,
            type: 'shortage',
            severity: daysLeft <= 2 ? 'critical' : 'warning',
            message: `${drug.name} will run out in ~${daysLeft} days at ${hospital?.name ?? 'hospital'}.`,
          };
        }
        return null;
      })
      .filter(Boolean) as AlertItem[];

    const expiryAlerts: AlertItem[] = state.hospitalStocks
      .map(stock => {
        const days = daysUntil(stock.batchExpiry);
        if (days <= 20) {
          const drug = state.drugs.find(d => d.id === stock.drugId);
          const hospital = state.hospitals.find(h => h.id === stock.hospitalId);
          return {
            id: `exp-${stock.hospitalId}-${stock.drugId}`,
            type: 'expiry',
            severity: days <= 7 ? 'critical' : 'warning',
            message: `Batch of ${drug?.name ?? 'drug'} expires in ${days} days at ${hospital?.name ?? 'hospital'}.`,
          };
        }
        return null;
      })
      .filter(Boolean) as AlertItem[];

    const vendorAlerts: AlertItem[] = state.vendors
      .filter(v => v.reliabilityScore < 0.8 || v.onTimeRate < 0.75)
      .map(v => ({
        id: `vendor-${v.id}`,
        type: 'vendor',
        severity: v.reliabilityScore < 0.7 ? 'critical' : 'warning',
        message: `Vendor ${v.name} reliability is ${Math.round(v.reliabilityScore * 100)}% with on-time rate ${Math.round(v.onTimeRate * 100)}%.`,
      }));

    return [...baseAlerts, ...shortageAlerts, ...expiryAlerts, ...vendorAlerts];
  },
}));
