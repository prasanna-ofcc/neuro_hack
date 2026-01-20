import { AlertItem, ConsumptionLog, Drug, Hospital, HospitalStock, PurchaseOrder, Vendor } from '../types';

export const drugs: Drug[] = [
  { id: 'd1', name: 'Amoxicillin 500mg', safetyStock: 500, dailyUseAvg: 80 },
  { id: 'd2', name: 'Heparin 5kU', safetyStock: 200, dailyUseAvg: 25 },
  { id: 'd3', name: 'Morphine 10mg', safetyStock: 150, dailyUseAvg: 20 },
  { id: 'd4', name: 'Insulin Lispro', safetyStock: 300, dailyUseAvg: 40 },
];

export const hospitals: Hospital[] = [
  { id: 'h1', name: 'CityCare General', region: 'North' },
  { id: 'h2', name: 'Metro Heart Institute', region: 'Central' },
];

export const hospitalStocks: HospitalStock[] = [
  { hospitalId: 'h1', drugId: 'd1', quantity: 640, batchExpiry: '2026-02-15' },
  { hospitalId: 'h1', drugId: 'd2', quantity: 180, batchExpiry: '2026-01-30' },
  { hospitalId: 'h1', drugId: 'd3', quantity: 90, batchExpiry: '2026-02-05' },
  { hospitalId: 'h1', drugId: 'd4', quantity: 320, batchExpiry: '2026-04-18' },
  { hospitalId: 'h2', drugId: 'd1', quantity: 420, batchExpiry: '2026-02-20' },
  { hospitalId: 'h2', drugId: 'd2', quantity: 140, batchExpiry: '2026-01-25' },
  { hospitalId: 'h2', drugId: 'd3', quantity: 110, batchExpiry: '2026-03-01' },
  { hospitalId: 'h2', drugId: 'd4', quantity: 260, batchExpiry: '2026-04-10' },
];

export const vendors: Vendor[] = [
  { id: 'v1', name: 'MediSupply Co.', contact: 'ops@medisupply.com', reliabilityScore: 0.92, onTimeRate: 0.9 },
  { id: 'v2', name: 'HealthBridge Logistics', contact: 'support@hbridge.com', reliabilityScore: 0.78, onTimeRate: 0.72 },
];

export const purchaseOrders: PurchaseOrder[] = [
  {
    id: 'po-101',
    drugId: 'd1',
    hospitalId: 'h1',
    vendorId: 'v1',
    quantity: 400,
    urgency: 'medium',
    status: 'pending',
    etaDays: 5,
    expectedDate: '2026-01-27',
  },
  {
    id: 'po-102',
    drugId: 'd3',
    hospitalId: 'h2',
    vendorId: 'v2',
    quantity: 220,
    urgency: 'high',
    status: 'delayed',
    etaDays: 3,
    expectedDate: '2026-01-24',
  },
  {
    id: 'po-103',
    drugId: 'd2',
    hospitalId: 'h1',
    vendorId: 'v2',
    quantity: 120,
    urgency: 'high',
    status: 'recommended',
    etaDays: 6,
    expectedDate: '2026-01-28',
  },
];

export const consumptionLogs: ConsumptionLog[] = [
  { id: 'c1', hospitalId: 'h1', drugId: 'd1', quantity: 70, date: '2026-01-18' },
  { id: 'c2', hospitalId: 'h1', drugId: 'd2', quantity: 20, date: '2026-01-18' },
  { id: 'c3', hospitalId: 'h2', drugId: 'd1', quantity: 55, date: '2026-01-18' },
  { id: 'c4', hospitalId: 'h2', drugId: 'd3', quantity: 18, date: '2026-01-17' },
  { id: 'c5', hospitalId: 'h1', drugId: 'd3', quantity: 15, date: '2026-01-16' },
];

export const baseAlerts: AlertItem[] = [
  { id: 'a1', type: 'shortage', severity: 'warning', message: 'Drug Heparin 5kU will run out in ~4 days at CityCare General.' },
  { id: 'a2', type: 'expiry', severity: 'warning', message: 'Batch of Morphine 10mg expires in 15 days at Metro Heart Institute.' },
  { id: 'a3', type: 'vendor', severity: 'critical', message: 'Vendor HealthBridge Logistics delayed multiple deliveries.' },
];
