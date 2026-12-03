import {
  CompanyProfile,
  CurrencyCode,
  InvoiceClient,
  InvoiceDocument,
  InvoiceLineItem,
  InvoiceStatus,
  ServicePreset,
} from '../types/invoice';

export const CURRENCY_META: Record<
  CurrencyCode,
  { symbolAr: string; symbolEn: string; label: string; decimals: number }
> = {
  SAR: { symbolAr: 'ر.س', symbolEn: 'SAR', label: 'ريال سعودي (SAR)', decimals: 2 },
  IQD: { symbolAr: 'د.ع', symbolEn: 'IQD', label: 'دينار عراقي (IQD)', decimals: 0 },
  AED: { symbolAr: 'د.إ', symbolEn: 'AED', label: 'درهم إماراتي (AED)', decimals: 2 },
  KWD: { symbolAr: 'د.ك', symbolEn: 'KWD', label: 'دينار كويتي (KWD)', decimals: 3 },
  USD: { symbolAr: '$', symbolEn: 'USD', label: 'دولار أمريكي (USD)', decimals: 2 },
  EUR: { symbolAr: '€', symbolEn: 'EUR', label: 'يورو (EUR)', decimals: 2 },
};

export const STATUS_LABELS: Record<
  InvoiceStatus,
  { label: string; textClass: string; bgClass: string }
> = {
  draft: { label: 'مسودة', textClass: 'text-[#475569]', bgClass: 'bg-[#F1F5F9]' },
  pending: { label: 'بانتظار السداد', textClass: 'text-[#B45309]', bgClass: 'bg-[#FEF3C7]' },
  partial: { label: 'مدفوعة جزئياً', textClass: 'text-[#1D4ED8]', bgClass: 'bg-[#DBEAFE]' },
  paid: { label: 'مدفوعة بالكامل', textClass: 'text-[#047857]', bgClass: 'bg-[#D1FAE5]' },
  overdue: { label: 'متأخرة السداد', textClass: 'text-[#B91C1C]', bgClass: 'bg-[#FEE2E2]' },
};

export function computeLineTotals(item: InvoiceLineItem) {
  const gross = Math.max(0, item.quantity) * Math.max(0, item.unitPrice);
  const discountRate = Math.min(100, Math.max(0, item.discountPercent)) / 100;
  const discountAmount = gross * discountRate;
  const net = gross - discountAmount;
  const vatAmount = net * (Math.max(0, item.taxRate) / 100);
  const total = net + vatAmount;
  return { gross, discountAmount, net, vatAmount, total };
}

export function computeInvoiceTotals(doc: InvoiceDocument) {
  let grossSubtotal = 0;
  let totalDiscount = 0;
  let netTaxable = 0;
  let totalVat = 0;
  let grandTotal = 0;

  for (const item of doc.items) {
    const line = computeLineTotals(item);
    grossSubtotal += line.gross;
    totalDiscount += line.discountAmount;
    netTaxable += line.net;
    totalVat += line.vatAmount;
    grandTotal += line.total;
  }

  const paid = doc.status === 'paid' ? grandTotal : Math.max(0, doc.paidAmount);
  const balanceDue = Math.max(0, grandTotal - paid);

  return {
    grossSubtotal,
    totalDiscount,
    netTaxable,
    totalVat,
    grandTotal,
    paid,
    balanceDue,
  };
}

export function formatMoney(amount: number, currency: CurrencyCode): string {
  const meta = CURRENCY_META[currency];
  return amount.toLocaleString('en-US', {
    minimumFractionDigits: meta.decimals,
    maximumFractionDigits: meta.decimals,
  });
}

export const DEFAULT_COMPANY_PROFILE: CompanyProfile = {
  name: 'شركة مدارا للحلول السيبرانية والرقمية',
  englishName: 'MADARA.com Cyber & Digital Solutions LLC',
  vatNumber: '310482910400003',
  crNumber: '1010648291',
  phone: '+966 55 412 8930',
  email: 'billing@madara.com',
  address: 'الرياض، حي العليا، طريق الملك فهد — برج الأعمال 14',
  bankName: 'مصرف الراجحي',
  iban: 'SA4480000214608010482910',
  accentColor: '#1D4ED8',
  defaultTaxRate: 15,
  footerNote:
    'شكراً لتعاملكم مع MADARA.com. يرجى سداد المستحقات قبل تاريخ الاستحقاق وإرسال إشعار التحويل على البريد المالي.',
};

export const INITIAL_CLIENTS: InvoiceClient[] = [
  {
    id: 'cli-1',
    name: 'م. طارق المنصور',
    company: 'مؤسسة ركاز للتقنية والتجارة',
    phone: '+966 50 773 1920',
    email: 'accounts@rekaz-tech.sa',
    vatNumber: '300918273600003',
    address: 'جدة، حي الروضة، شارع التحلية',
  },
  {
    id: 'cli-2',
    name: 'سارة العبدالله',
    company: 'متجر أطياف للإلكترونيات',
    phone: '+964 770 482 1109',
    email: 'finance@atyaf-store.iq',
    vatNumber: '300112233400003',
    address: 'بغداد، المنصور، شارع 14 رمضان',
  },
];

export const INITIAL_SERVICES: ServicePreset[] = [
  {
    id: 'srv-1',
    title: 'تصميم وتطوير متجر إلكتروني متكامل',
    description: 'تصميم واجهة أمامية + لوحة إدارة + ربط الدفع والشحن',
    unitPrice: 4500,
    taxRate: 15,
  },
  {
    id: 'srv-2',
    title: 'اشتراك صيانة ودعم فني شهري',
    description: 'مراقبة الأداء، النسخ الاحتياطي، والتحديثات الأمنية',
    unitPrice: 850,
    taxRate: 15,
  },
  {
    id: 'srv-3',
    title: 'ربط واجهات برمجية API وأتمتة الفواتير',
    description: 'تكامل برمجي مع أنظمة المحاسبة ورمز QR',
    unitPrice: 2200,
    taxRate: 15,
  },
];

export const INITIAL_INVOICES: InvoiceDocument[] = [
  {
    id: 'inv-1001',
    docType: 'tax_invoice',
    number: 'INV-2026-1042',
    issueDate: '2026-12-01',
    dueDate: '2026-12-15',
    currency: 'SAR',
    language: 'bilingual',
    status: 'paid',
    paidAmount: 6152.5,
    client: {
      name: 'م. طارق المنصور',
      company: 'مؤسسة ركاز للتقنية والتجارة',
      phone: '+966 50 773 1920',
      email: 'accounts@rekaz-tech.sa',
      vatNumber: '300918273600003',
      address: 'جدة، حي الروضة، شارع التحلية',
    },
    items: [
      {
        id: 'li-1',
        description: 'تصميم وتطوير منصة تجارة إلكترونية متكاملة',
        quantity: 1,
        unitPrice: 4500,
        discountPercent: 0,
        taxRate: 15,
      },
      {
        id: 'li-2',
        description: 'اشتراك صيانة واستضافة مُدارة لمدة شهر',
        quantity: 1,
        unitPrice: 850,
        discountPercent: 0,
        taxRate: 15,
      },
    ],
    notes: 'تم تسليم النسخة النهائية وتفعيل النطاق الرسمي بنجاح.',
    showBankDetails: true,
    createdAt: '2026-12-01 10:15',
  },
  {
    id: 'inv-1002',
    docType: 'tax_invoice',
    number: 'INV-2026-1043',
    issueDate: '2026-12-02',
    dueDate: '2026-12-20',
    currency: 'SAR',
    language: 'ar',
    status: 'partial',
    paidAmount: 1200,
    client: {
      name: 'سارة العبدالله',
      company: 'متجر أطياف للإلكترونيات',
      phone: '+964 770 482 1109',
      email: 'finance@atyaf-store.iq',
      vatNumber: '300112233400003',
      address: 'بغداد، المنصور، شارع 14 رمضان',
    },
    items: [
      {
        id: 'li-3',
        description: 'ربط واجهات برمجية API وأتمتة الفواتير',
        quantity: 1,
        unitPrice: 2200,
        discountPercent: 5,
        taxRate: 15,
      },
    ],
    notes: 'تم استلام دفعة مقدمة 1,200 ر.س والباقي عند التشغيل النهائي.',
    showBankDetails: true,
    createdAt: '2026-12-02 14:30',
  },
  {
    id: 'quo-2001',
    docType: 'quotation',
    number: 'QUO-2026-0815',
    issueDate: '2026-12-02',
    dueDate: '2026-12-30',
    currency: 'SAR',
    language: 'bilingual',
    status: 'pending',
    paidAmount: 0,
    client: {
      name: 'شركة النظم المتقدمة',
      company: 'شركة النظم المتقدمة للاستشارات',
      phone: '+966 55 901 3344',
      email: 'procurement@nuzum.sa',
      vatNumber: '311223344500003',
      address: 'الخبر، حي العقربية',
    },
    items: [
      {
        id: 'li-4',
        description: 'تطوير لوحة تحكم مالية وتحليل مبيعات مخصصة',
        quantity: 1,
        unitPrice: 6800,
        discountPercent: 10,
        taxRate: 15,
      },
    ],
    notes: 'عرض السعر ساري لمدة 28 يوماً من تاريخ الإصدار.',
    showBankDetails: true,
    createdAt: '2026-12-02 18:00',
  },
];
