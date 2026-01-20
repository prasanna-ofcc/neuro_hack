export type Role = 'hospital-admin' | 'procurement-officer' | 'vendor' | 'central-authority';

export interface Drug {
  id: string;
  name: string;
  safetyStock: number;
  dailyUseAvg: number;
}

export interface Hospital {
  id: string;
  name: string;
  region: string;
}

export interface HospitalStock {
  hospitalId: string;
  drugId: string;
  quantity: number;
  batchExpiry: string; // ISO date
}

export interface Vendor {
  id: string;
  name: string;
  contact: string;
  reliabilityScore: number; // 0-1
  onTimeRate: number; // 0-1
}

export type OrderStatus = 'recommended' | 'pending' | 'approved' | 'shipped' | 'delivered' | 'delayed';

export interface PurchaseOrder {
  id: string;
  drugId: string;
  hospitalId: string;
  vendorId: string;
  quantity: number;
  urgency: 'low' | 'medium' | 'high';
  status: OrderStatus;
  etaDays: number;
  expectedDate: string;
}

export interface ConsumptionLog {
  id: string;
  hospitalId: string;
  drugId: string;
  quantity: number;
  date: string;
}

export interface AlertItem {
  id: string;
  type: 'shortage' | 'expiry' | 'vendor';
  message: string;
  severity: 'info' | 'warning' | 'critical';
}
