export type InvoiceDocType = 'tax_invoice' | 'simplified' | 'quotation';

export type InvoiceStatus = 'draft' | 'pending' | 'partial' | 'paid' | 'overdue';

export type InvoiceLanguage = 'ar' | 'en' | 'bilingual';

export type CurrencyCode = 'SAR' | 'IQD' | 'AED' | 'KWD' | 'USD' | 'EUR';

export interface CompanyProfile {
  name: string;
  englishName: string;
  vatNumber: string;
  crNumber: string;
  phone: string;
  email: string;
  address: string;
  bankName: string;
  iban: string;
  accentColor: string;
  logoDataUrl?: string;
  defaultTaxRate: number;
  footerNote: string;
}

export interface InvoiceClient {
  id: string;
  name: string;
  company: string;
  phone: string;
  email: string;
  vatNumber: string;
  address: string;
}

export interface ServicePreset {
  id: string;
  title: string;
  description: string;
  unitPrice: number;
  taxRate: number;
}

export interface InvoiceLineItem {
  id: string;
  description: string;
  quantity: number;
  unitPrice: number;
  discountPercent: number;
  taxRate: number;
}

export interface InvoiceDocument {
  id: string;
  docType: InvoiceDocType;
  number: string;
  issueDate: string;
  dueDate: string;
  currency: CurrencyCode;
  language: InvoiceLanguage;
  status: InvoiceStatus;
  paidAmount: number;
  client: {
    name: string;
    company: string;
    phone: string;
    email: string;
    vatNumber: string;
    address: string;
  };
  items: InvoiceLineItem[];
  notes: string;
  showBankDetails: boolean;
  createdAt: string;
}
