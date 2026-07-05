export interface User {
  id: number;
  name: string;
  email: string;
  role: 'admin' | 'user';
  phone?: string;
  address?: string;
  is_active: boolean;
  created_at: string;
}

export interface Service {
  id: number;
  code: string;
  name: string;
  category: 'Transit' | 'Maritime' | 'Logistique' | 'Taxes';
  unit: string;
  price: number;
  taxable: boolean;
  tva_10: boolean;
  rg: boolean;
  description?: string;
  status: 'active' | 'inactive';
}

export interface Client {
  id: number;
  code: string;
  name: string;
  ice?: string;
  email: string;
  phone: string;
  address: string;
  city: string;
  totalInvoices: number;
  status: 'active' | 'inactive';
}

export interface InvoiceItem {
  id?: number;
  service: string;
  quantity: number;
  price: number;
  taxable: boolean;
  tva_10: boolean;
  rg: boolean;
  total: number;
}

export interface InvoiceReferences {
  dum: string;
  rtc: string;
  poids: string;
  bl: string;
  bureau: string;
}

export interface Invoice {
  id: number;
  number: string;
  client_id?: number;
  client_name: string;
  client_ice?: string;
  date: string;
  amount: number;
  tax_regional: number;
  tva: number;
  tva_10: number;
  tva_transport: number;
  total_ttc: number;
  status: 'paid' | 'pending' | 'overdue';
  rg_percentage: number;
  tva_percentage: number;
  created_by_name: string;
}

export interface SystemSettings {
  rg_percentage: number;
  tva_percentage: number;
}

export interface CompanyInfo {
  name: string;
  address: string;
  phone: string;
  email: string;
  rc: string;
  if: string;
  tp: string;
  cnss: string;
  ice: string;
}

export const companyInfo: CompanyInfo = {
  name: 'EXCEL CLEARANCE',
  address: 'Imm 23 Appt 11 Etage 6 Rue Boured Roches Noires, Casablanca',
  phone: '06 56 14 93 20',
  email: 'info@excelclearance.com',
  rc: '579713',
  if: '53726736',
  tp: '31302273',
  cnss: '4993929',
  ice: '003266276000038',
};
