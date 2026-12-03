import { useEffect, useMemo, useState } from 'react';
import {
  ArrowRightLeft,
  Building2,
  Check,
  CheckCircle2,
  Copy,
  Download,
  FilePlus2,
  FileSpreadsheet,
  FileText,
  Landmark,
  MessageSquare,
  Plus,
  Printer,
  RotateCcw,
  Save,
  Search,
  Sparkles,
  Trash2,
  Upload,
  UserPlus,
  Users,
  Wallet,
} from 'lucide-react';
import { InvoicePaper } from '../components/InvoicePaper';
import {
  CompanyProfile,
  CurrencyCode,
  InvoiceClient,
  InvoiceDocType,
  InvoiceDocument,
  InvoiceLanguage,
  InvoiceLineItem,
  InvoiceStatus,
  ServicePreset,
} from '../types/invoice';
import {
  CURRENCY_META,
  DEFAULT_COMPANY_PROFILE,
  INITIAL_CLIENTS,
  INITIAL_INVOICES,
  INITIAL_SERVICES,
  STATUS_LABELS,
  computeInvoiceTotals,
  computeLineTotals,
  formatMoney,
} from '../utils/invoiceMath';

interface InvoiceStudioPageProps {
  onNotify: (message: string) => void;
}

type StudioTab = 'editor' | 'ledger' | 'crm' | 'branding';

const COMPANY_KEY = 'midar_inv_company_v1';
const CLIENTS_KEY = 'midar_inv_clients_v1';
const SERVICES_KEY = 'midar_inv_services_v1';
const DOCS_KEY = 'midar_inv_docs_v1';

const ACCENT_SWATCHES = ['#1D4ED8', '#0F172A', '#047857', '#B45309', '#7C3AED', '#BE123C'];

function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

function addDaysIso(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
}

function createNextNumber(docType: InvoiceDocType, existing: InvoiceDocument[]): string {
  const prefix = docType === 'quotation' ? 'QUO' : 'INV';
  const year = new Date().getFullYear();
  const count = existing.filter((d) =>
    docType === 'quotation' ? d.docType === 'quotation' : d.docType !== 'quotation'
  ).length;
  return `${prefix}-${year}-${String(1044 + count).padStart(4, '0')}`;
}

function makeEmptyDoc(
  docType: InvoiceDocType,
  company: CompanyProfile,
  existing: InvoiceDocument[],
  client?: Partial<InvoiceClient>
): InvoiceDocument {
  return {
    id: `doc-${Date.now()}`,
    docType,
    number: createNextNumber(docType, existing),
    issueDate: todayIso(),
    dueDate: addDaysIso(docType === 'quotation' ? 21 : 14),
    currency: 'SAR',
    language: 'bilingual',
    status: 'pending',
    paidAmount: 0,
    client: {
      name: client?.name ?? '',
      company: client?.company ?? '',
      phone: client?.phone ?? '',
      email: client?.email ?? '',
      vatNumber: client?.vatNumber ?? '',
      address: client?.address ?? '',
    },
    items: [
      {
        id: `li-${Date.now()}`,
        description: 'تطوير وتجهيز خدمة برمجية مخصصة',
        quantity: 1,
        unitPrice: 1500,
        discountPercent: 0,
        taxRate: company.defaultTaxRate,
      },
    ],
    notes:
      docType === 'quotation'
        ? 'عرض السعر ساري لمدة 21 يوماً من تاريخ الإصدار.'
        : 'يرجى إرسال إشعار التحويل البنكي بعد السداد.',
    showBankDetails: true,
    createdAt: new Date().toISOString().slice(0, 16).replace('T', ' '),
  };
}

function downloadFile(filename: string, content: string, mime: string) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function InvoiceStudioPage({ onNotify }: InvoiceStudioPageProps) {
  const [activeTab, setActiveTab] = useState<StudioTab>('editor');

  const [company, setCompany] = useState<CompanyProfile>(() => {
    try {
      const saved = localStorage.getItem(COMPANY_KEY);
      if (saved) return { ...DEFAULT_COMPANY_PROFILE, ...JSON.parse(saved) };
    } catch {
      // ignore
    }
    return DEFAULT_COMPANY_PROFILE;
  });

  const [clients, setClients] = useState<InvoiceClient[]>(() => {
    try {
      const saved = localStorage.getItem(CLIENTS_KEY);
      if (saved) return JSON.parse(saved);
    } catch {
      // ignore
    }
    return INITIAL_CLIENTS;
  });

  const [services, setServices] = useState<ServicePreset[]>(() => {
    try {
      const saved = localStorage.getItem(SERVICES_KEY);
      if (saved) return JSON.parse(saved);
    } catch {
      // ignore
    }
    return INITIAL_SERVICES;
  });

  const [documents, setDocuments] = useState<InvoiceDocument[]>(() => {
    try {
      const saved = localStorage.getItem(DOCS_KEY);
      if (saved) return JSON.parse(saved);
    } catch {
      // ignore
    }
    return INITIAL_INVOICES;
  });

  const [activeDoc, setActiveDoc] = useState<InvoiceDocument>(() => documents[0] ?? makeEmptyDoc('tax_invoice', company, []));

  // Ledger state
  const [ledgerSearch, setLedgerSearch] = useState('');
  const [ledgerTypeFilter, setLedgerTypeFilter] = useState<'all' | InvoiceDocType>('all');
  const [ledgerStatusFilter, setLedgerStatusFilter] = useState<'all' | InvoiceStatus>('all');
  const [kpiCurrency, setKpiCurrency] = useState<CurrencyCode>('SAR');

  // CRM forms
  const [newClient, setNewClient] = useState<Omit<InvoiceClient, 'id'>>({
    name: '',
    company: '',
    phone: '',
    email: '',
    vatNumber: '',
    address: '',
  });
  const [newService, setNewService] = useState<Omit<ServicePreset, 'id'>>({
    title: '',
    description: '',
    unitPrice: 500,
    taxRate: company.defaultTaxRate,
  });

  const [copiedWhatsapp, setCopiedWhatsapp] = useState(false);

  useEffect(() => {
    try {
      localStorage.setItem(COMPANY_KEY, JSON.stringify(company));
    } catch {
      // ignore
    }
  }, [company]);

  useEffect(() => {
    try {
      localStorage.setItem(CLIENTS_KEY, JSON.stringify(clients));
    } catch {
      // ignore
    }
  }, [clients]);

  useEffect(() => {
    try {
      localStorage.setItem(SERVICES_KEY, JSON.stringify(services));
    } catch {
      // ignore
    }
  }, [services]);

  useEffect(() => {
    try {
      localStorage.setItem(DOCS_KEY, JSON.stringify(documents));
    } catch {
      // ignore
    }
  }, [documents]);

  const activeTotals = useMemo(() => computeInvoiceTotals(activeDoc), [activeDoc]);

  const kpiStats = useMemo(() => {
    const matchingDocs = documents.filter((d) => d.currency === kpiCurrency);
    const invoicesOnly = matchingDocs.filter((d) => d.docType !== 'quotation');
    let billedTotal = 0;
    let collectedTotal = 0;
    let outstandingTotal = 0;
    let vatTotal = 0;

    for (const d of invoicesOnly) {
      const t = computeInvoiceTotals(d);
      billedTotal += t.grandTotal;
      collectedTotal += t.paid;
      outstandingTotal += t.balanceDue;
      vatTotal += t.totalVat;
    }

    return {
      invoiceCount: invoicesOnly.length,
      quoteCount: matchingDocs.filter((d) => d.docType === 'quotation').length,
      billedTotal,
      collectedTotal,
      outstandingTotal,
      vatTotal,
    };
  }, [documents, kpiCurrency]);

  const filteredLedger = useMemo(() => {
    const q = ledgerSearch.trim().toLowerCase();
    return documents.filter((d) => {
      const matchesType = ledgerTypeFilter === 'all' || d.docType === ledgerTypeFilter;
      const matchesStatus = ledgerStatusFilter === 'all' || d.status === ledgerStatusFilter;
      const matchesQuery =
        !q ||
        d.number.toLowerCase().includes(q) ||
        d.client.name.toLowerCase().includes(q) ||
        d.client.company.toLowerCase().includes(q);
      return matchesType && matchesStatus && matchesQuery;
    });
  }, [documents, ledgerSearch, ledgerTypeFilter, ledgerStatusFilter]);

  const handleSaveDoc = () => {
    setDocuments((prev) => {
      const exists = prev.some((d) => d.id === activeDoc.id);
      if (exists) {
        return prev.map((d) => (d.id === activeDoc.id ? activeDoc : d));
      }
      return [activeDoc, ...prev];
    });
    onNotify(`تم حفظ المستند ${activeDoc.number} في السجل`);
  };

  const handleCreateNewDoc = (docType: InvoiceDocType) => {
    const fresh = makeEmptyDoc(docType, company, documents);
    setActiveDoc(fresh);
    setActiveTab('editor');
    onNotify(docType === 'quotation' ? 'تم تجهيز عرض سعر جديد' : 'تم تجهيز فاتورة ضريبية جديدة');
  };

  const handleSelectClientFromCrm = (clientId: string) => {
    const found = clients.find((c) => c.id === clientId);
    if (!found) return;
    setActiveDoc((prev) => ({
      ...prev,
      client: {
        name: found.name,
        company: found.company,
        phone: found.phone,
        email: found.email,
        vatNumber: found.vatNumber,
        address: found.address,
      },
    }));
  };

  const handleSaveActiveClientToCrm = () => {
    if (!activeDoc.client.name.trim() && !activeDoc.client.company.trim()) {
      onNotify('يرجى إدخال اسم العميل أو المنشأة أولاً');
      return;
    }
    const clientRecord: InvoiceClient = {
      id: `cli-${Date.now()}`,
      name: activeDoc.client.name.trim() || activeDoc.client.company.trim(),
      company: activeDoc.client.company.trim(),
      phone: activeDoc.client.phone.trim(),
      email: activeDoc.client.email.trim(),
      vatNumber: activeDoc.client.vatNumber.trim(),
      address: activeDoc.client.address.trim(),
    };
    setClients((prev) => [clientRecord, ...prev]);
    onNotify('تم حفظ العميل في دفتر العملاء');
  };

  const handleAddItemFromService = (serviceId: string) => {
    const preset = services.find((s) => s.id === serviceId);
    if (!preset) return;
    const item: InvoiceLineItem = {
      id: `li-${Date.now()}`,
      description: preset.title,
      quantity: 1,
      unitPrice: preset.unitPrice,
      discountPercent: 0,
      taxRate: preset.taxRate,
    };
    setActiveDoc((prev) => ({ ...prev, items: [...prev.items, item] }));
  };

  const handleAddEmptyItem = () => {
    const item: InvoiceLineItem = {
      id: `li-${Date.now()}`,
      description: '',
      quantity: 1,
      unitPrice: 0,
      discountPercent: 0,
      taxRate: company.defaultTaxRate,
    };
    setActiveDoc((prev) => ({ ...prev, items: [...prev.items, item] }));
  };

  const handleUpdateItem = (itemId: string, patch: Partial<InvoiceLineItem>) => {
    setActiveDoc((prev) => ({
      ...prev,
      items: prev.items.map((it) => (it.id === itemId ? { ...it, ...patch } : it)),
    }));
  };

  const handleDuplicateItem = (item: InvoiceLineItem) => {
    const copy: InvoiceLineItem = { ...item, id: `li-${Date.now()}` };
    setActiveDoc((prev) => ({ ...prev, items: [...prev.items, copy] }));
  };

  const handleRemoveItem = (itemId: string) => {
    setActiveDoc((prev) => {
      if (prev.items.length <= 1) return prev;
      return { ...prev, items: prev.items.filter((it) => it.id !== itemId) };
    });
  };

  const handleCopyWhatsapp = async () => {
    const cMeta = CURRENCY_META[activeDoc.currency];
    const docLabel = activeDoc.docType === 'quotation' ? 'عرض سعر' : 'فاتورة ضريبية';
    const lines = activeDoc.items
      .map(
        (it, i) =>
          `${i + 1}. ${it.description || 'بند'} (${it.quantity} × ${formatMoney(
            it.unitPrice,
            activeDoc.currency
          )}) = ${formatMoney(computeLineTotals(it).total, activeDoc.currency)} ${cMeta.symbolAr}`
      )
      .join('\n');

    const text = [
      `*${docLabel} رقم: ${activeDoc.number}*`,
      `من: ${company.name}`,
      `إلى: ${activeDoc.client.company || activeDoc.client.name || 'عميلنا العزيز'}`,
      `التاريخ: ${activeDoc.issueDate}`,
      '',
      'التفاصيل:',
      lines,
      '',
      `الضريبة: ${formatMoney(activeTotals.totalVat, activeDoc.currency)} ${cMeta.symbolAr}`,
      `*الإجمالي المستحق: ${formatMoney(activeTotals.grandTotal, activeDoc.currency)} ${cMeta.symbolAr}*`,
      activeDoc.showBankDetails && company.iban
        ? `\nالتحويل البنكي: ${company.bankName}\nIBAN: ${company.iban}`
        : '',
    ]
      .filter(Boolean)
      .join('\n');

    await navigator.clipboard?.writeText(text);
    setCopiedWhatsapp(true);
    setTimeout(() => setCopiedWhatsapp(false), 1800);
    onNotify('تم نسخ ملخص الفاتورة جاهزاً للإرسال عبر واتساب');
  };

  const handleExportActiveCsv = () => {
    const header = ['الرقم', 'الوصف', 'الكمية', 'سعر الوحدة', 'الخصم %', 'الضريبة %', 'الإجمالي'];
    const rows = activeDoc.items.map((it, idx) => [
      String(idx + 1),
      `"${it.description.replace(/"/g, '""')}"`,
      String(it.quantity),
      String(it.unitPrice),
      String(it.discountPercent),
      String(it.taxRate),
      computeLineTotals(it).total.toFixed(2),
    ]);
    const csv = '\uFEFF' + [header.join(','), ...rows.map((r) => r.join(','))].join('\n');
    downloadFile(`${activeDoc.number}.csv`, csv, 'text/csv;charset=utf-8');
    onNotify('تم تصدير بنود المستند بصيغة CSV');
  };

  const handleExportActiveJson = () => {
    downloadFile(
      `${activeDoc.number}.json`,
      JSON.stringify({ company, document: activeDoc, totals: activeTotals }, null, 2),
      'application/json'
    );
    onNotify('تم تصدير المستند بصيغة JSON');
  };

  const handleConvertQuoteToInvoice = (quote: InvoiceDocument) => {
    const converted: InvoiceDocument = {
      ...quote,
      id: `doc-${Date.now()}`,
      docType: 'tax_invoice',
      number: createNextNumber('tax_invoice', documents),
      issueDate: todayIso(),
      dueDate: addDaysIso(14),
      status: 'pending',
      paidAmount: 0,
      notes: `محولة من عرض السعر رقم ${quote.number}. ${quote.notes}`,
      createdAt: new Date().toISOString().slice(0, 16).replace('T', ' '),
    };
    setDocuments((prev) => [converted, ...prev]);
    setActiveDoc(converted);
    setActiveTab('editor');
    onNotify(`تم تحويل عرض السعر ${quote.number} إلى فاتورة ضريبية ${converted.number}`);
  };

  const handleMarkPaid = (docId: string) => {
    setDocuments((prev) =>
      prev.map((d) => {
        if (d.id !== docId) return d;
        const tot = computeInvoiceTotals(d);
        return { ...d, status: 'paid', paidAmount: tot.grandTotal };
      })
    );
    if (activeDoc.id === docId) {
      setActiveDoc((prev) => ({
        ...prev,
        status: 'paid',
        paidAmount: computeInvoiceTotals(prev).grandTotal,
      }));
    }
    onNotify('تم تحديث حالة الفاتورة إلى مدفوعة بالكامل');
  };

  const handleDeleteDoc = (docId: string) => {
    setDocuments((prev) => prev.filter((d) => d.id !== docId));
    onNotify('تم حذف المستند من السجل');
  };

  const handleExportLedgerCsv = () => {
    const header = [
      'رقم المستند',
      'النوع',
      'الحالة',
      'العميل',
      'المنشأة',
      'تاريخ الإصدار',
      'العملة',
      'الصافي قبل الضريبة',
      'الضريبة',
      'الإجمالي',
      'المدفوع',
    ];
    const rows = filteredLedger.map((d) => {
      const t = computeInvoiceTotals(d);
      return [
        d.number,
        d.docType === 'quotation' ? 'عرض سعر' : d.docType === 'simplified' ? 'فاتورة مبسطة' : 'فاتورة ضريبية',
        STATUS_LABELS[d.status].label,
        `"${d.client.name.replace(/"/g, '""')}"`,
        `"${d.client.company.replace(/"/g, '""')}"`,
        d.issueDate,
        d.currency,
        t.netTaxable.toFixed(2),
        t.totalVat.toFixed(2),
        t.grandTotal.toFixed(2),
        t.paid.toFixed(2),
      ].join(',');
    });
    const csv = '\uFEFF' + [header.join(','), ...rows].join('\n');
    downloadFile(`midar-ledger-${todayIso()}.csv`, csv, 'text/csv;charset=utf-8');
    onNotify('تم تصدير السجل المالي بصيغة CSV');
  };

  const handleExportFullBackup = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      company,
      clients,
      services,
      documents,
    };
    downloadFile(`midar-invoice-backup-${todayIso()}.json`, JSON.stringify(payload, null, 2), 'application/json');
    onNotify('تم تنزيل نسخة احتياطية كاملة بصيغة JSON');
  };

  const handleImportBackup = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        if (parsed.company) setCompany({ ...DEFAULT_COMPANY_PROFILE, ...parsed.company });
        if (Array.isArray(parsed.clients)) setClients(parsed.clients);
        if (Array.isArray(parsed.services)) setServices(parsed.services);
        if (Array.isArray(parsed.documents)) {
          setDocuments(parsed.documents);
          if (parsed.documents[0]) setActiveDoc(parsed.documents[0]);
        }
        onNotify('تمت استعادة النسخة الاحتياطية بنجاح');
      } catch {
        onNotify('تعذر قراءة ملف النسخة الاحتياطية');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      setCompany((prev) => ({ ...prev, logoDataUrl: String(reader.result) }));
      onNotify('تم تحديث شعار المنشأة على الفواتير');
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleAddClient = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newClient.name.trim() && !newClient.company.trim()) {
      onNotify('أدخل اسم العميل أو المنشأة');
      return;
    }
    const created: InvoiceClient = {
      id: `cli-${Date.now()}`,
      name: newClient.name.trim() || newClient.company.trim(),
      company: newClient.company.trim(),
      phone: newClient.phone.trim(),
      email: newClient.email.trim(),
      vatNumber: newClient.vatNumber.trim(),
      address: newClient.address.trim(),
    };
    setClients((prev) => [created, ...prev]);
    setNewClient({ name: '', company: '', phone: '', email: '', vatNumber: '', address: '' });
    onNotify('تمت إضافة العميل بنجاح');
  };

  const handleAddService = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newService.title.trim()) {
      onNotify('أدخل عنوان الخدمة أو المنتج');
      return;
    }
    const created: ServicePreset = {
      id: `srv-${Date.now()}`,
      title: newService.title.trim(),
      description: newService.description.trim(),
      unitPrice: Math.max(0, Number(newService.unitPrice) || 0),
      taxRate: Math.max(0, Number(newService.taxRate) || 0),
    };
    setServices((prev) => [created, ...prev]);
    setNewService({ title: '', description: '', unitPrice: 500, taxRate: company.defaultTaxRate });
    onNotify('تمت إضافة الخدمة إلى الكتالوج');
  };

  const handleCreatePlanInvoice = (planTitle: string, price: number) => {
    const doc: InvoiceDocument = {
      ...makeEmptyDoc('tax_invoice', company, documents),
      items: [
        {
          id: `li-${Date.now()}`,
          description: `اشتراك ${planTitle} — استوديو الفواتير والمحاسبة`,
          quantity: 1,
          unitPrice: price,
          discountPercent: 0,
          taxRate: company.defaultTaxRate,
        },
      ],
      notes: 'ترخيص تجاري رسمي قابل للتخصيص وإصدار الفواتير للعملاء.',
    };
    setActiveDoc(doc);
    setActiveTab('editor');
    onNotify(`تم تجهيز فاتورة اشتراك ${planTitle} في المحرر`);
  };

  const tabs: { id: StudioTab; label: string; count?: number }[] = [
    { id: 'editor', label: 'محرر الفاتورة وعرض السعر' },
    { id: 'ledger', label: 'سجل الفواتير والمالية', count: documents.length },
    { id: 'crm', label: 'العملاء والخدمات', count: clients.length + services.length },
    { id: 'branding', label: 'هوية المنشأة والباقات' },
  ];

  const kpiMeta = CURRENCY_META[kpiCurrency];

  return (
    <div className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-6">
      {/* Studio Top Bar (hidden during print) */}
      <div className="no-print bg-[#0B0F19] text-white rounded-2xl p-6 sm:p-8 border border-[#1E293B]">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <p className="text-xs font-semibold text-[#60A5FA]">
              المنتج التجاري الرئيسي · ZATCA UTF-8 TLV QR · طباعة A4 فورية
            </p>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-white">
              استوديو الفواتير الإلكترونية وعروض الأسعار والمحاسبة
            </h1>
            <p className="text-sm text-[#CBD5E1] leading-relaxed">
              أصدر فواتير ضريبية ثنائية اللغة وعروض أسعار قابلة للتحويل بضغطة زر مع رمز استجابة سريعة TLV حقيقي، وإدارة العملاء، وتتبع المدفوعات والضرائب بالكامل في متصفحك.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => handleCreateNewDoc('tax_invoice')}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap"
            >
              <FilePlus2 className="w-4 h-4" />
              <span>فاتورة جديدة</span>
            </button>
            <button
              type="button"
              onClick={() => handleCreateNewDoc('quotation')}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-white/20 bg-white/10 hover:bg-white/15 text-white text-xs sm:text-sm font-medium transition-colors whitespace-nowrap"
            >
              <FileText className="w-4 h-4" />
              <span>عرض سعر جديد</span>
            </button>
          </div>
        </div>

        {/* Studio Navigation Tabs */}
        <div className="mt-6 pt-5 border-t border-white/10 flex items-center gap-2 overflow-x-auto">
          {tabs.map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`px-4 py-2 rounded-lg text-xs sm:text-sm font-medium transition-colors whitespace-nowrap shrink-0 flex items-center gap-2 ${
                  active
                    ? 'bg-white text-[#0F172A] font-semibold'
                    : 'bg-white/10 text-[#CBD5E1] hover:bg-white/15 hover:text-white'
                }`}
              >
                <span>{tab.label}</span>
                {tab.count !== undefined && (
                  <span
                    className={`font-mono text-xs tabular-nums ${
                      active ? 'text-[#2563EB]' : 'text-[#94A3B8]'
                    }`}
                  >
                    ({tab.count})
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* TAB 1: EDITOR + LIVE A4 PREVIEW */}
      {activeTab === 'editor' && (
        <div className="space-y-5">
          {/* Action Toolbar */}
          <div className="no-print bg-white border border-[#E4E7EC] rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleSaveDoc}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#0F172A] hover:bg-[#2563EB] text-white text-xs font-semibold transition-colors"
              >
                <Save className="w-4 h-4" />
                <span>حفظ في السجل</span>
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-xs font-semibold transition-colors"
              >
                <Printer className="w-4 h-4" />
                <span>طباعة / تصدير PDF</span>
              </button>
              <button
                type="button"
                onClick={handleCopyWhatsapp}
                className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-[#E4E7EC] bg-[#F8FAFC] hover:bg-[#EFF6FF] text-[#0F172A] text-xs font-medium transition-colors"
              >
                {copiedWhatsapp ? (
                  <Check className="w-4 h-4 text-[#047857]" />
                ) : (
                  <MessageSquare className="w-4 h-4 text-[#047857]" />
                )}
                <span>{copiedWhatsapp ? 'تم النسخ' : 'نسخ ملخص واتساب'}</span>
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {activeDoc.docType === 'quotation' && (
                <button
                  type="button"
                  onClick={() => handleConvertQuoteToInvoice(activeDoc)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#BFDBFE] bg-[#EFF6FF] hover:bg-[#DBEAFE] text-[#1D4ED8] text-xs font-semibold transition-colors"
                >
                  <ArrowRightLeft className="w-3.5 h-3.5" />
                  <span>تحويل إلى فاتورة</span>
                </button>
              )}
              <button
                type="button"
                onClick={handleExportActiveCsv}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#E4E7EC] text-xs text-[#334155] hover:bg-[#F8FAFC]"
              >
                <FileSpreadsheet className="w-3.5 h-3.5" />
                <span>CSV</span>
              </button>
              <button
                type="button"
                onClick={handleExportActiveJson}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#E4E7EC] text-xs text-[#334155] hover:bg-[#F8FAFC]"
              >
                <Download className="w-3.5 h-3.5" />
                <span>JSON</span>
              </button>
            </div>
          </div>

          {/* 12-Col Split: Editor Form & Live Print Sheet */}
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
            {/* Left Editor Column */}
            <div className="no-print xl:col-span-6 space-y-5">
              {/* Document Metadata */}
              <div className="bg-white border border-[#E4E7EC] rounded-2xl p-5 space-y-4">
                <h2 className="font-display text-sm font-bold text-[#0F172A]">
                  بيانات المستند والعملة
                </h2>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs text-[#475569] mb-1">نوع المستند</label>
                    <select
                      value={activeDoc.docType}
                      onChange={(e) =>
                        setActiveDoc((prev) => ({
                          ...prev,
                          docType: e.target.value as InvoiceDocType,
                        }))
                      }
                      className="w-full h-10 px-3 rounded-lg border border-[#E4E7EC] bg-[#F8FAFC] text-xs font-medium text-[#0F172A]"
                    >
                      <option value="tax_invoice">فاتورة ضريبية</option>
                      <option value="simplified">فاتورة ضريبية مبسطة</option>
                      <option value="quotation">عرض سعر</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs text-[#475569] mb-1">رقم المستند</label>
                    <input
                      type="text"
                      dir="ltr"
                      value={activeDoc.number}
                      onChange={(e) =>
                        setActiveDoc((prev) => ({ ...prev, number: e.target.value }))
                      }
                      className="w-full h-10 px-3 rounded-lg border border-[#E4E7EC] bg-[#F8FAFC] font-mono text-xs text-[#0F172A]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs text-[#475569] mb-1">حالة السداد</label>
                    <select
                      value={activeDoc.status}
                      onChange={(e) => {
                        const status = e.target.value as InvoiceStatus;
                        setActiveDoc((prev) => ({
                          ...prev,
                          status,
                          paidAmount:
                            status === 'paid'
                              ? computeInvoiceTotals(prev).grandTotal
                              : status === 'draft' || status === 'pending'
                                ? 0
                                : prev.paidAmount,
                        }));
                      }}
                      className="w-full h-10 px-3 rounded-lg border border-[#E4E7EC] bg-[#F8FAFC] text-xs font-medium text-[#0F172A]"
                    >
                      <option value="draft">مسودة</option>
                      <option value="pending">بانتظار السداد</option>
                      <option value="partial">مدفوعة جزئياً</option>
                      <option value="paid">مدفوعة بالكامل</option>
                      <option value="overdue">متأخرة السداد</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                  <div>
                    <label className="block text-xs text-[#475569] mb-1">تاريخ الإصدار</label>
                    <input
                      type="date"
                      dir="ltr"
                      value={activeDoc.issueDate}
                      onChange={(e) =>
                        setActiveDoc((prev) => ({ ...prev, issueDate: e.target.value }))
                      }
                      className="w-full h-10 px-2.5 rounded-lg border border-[#E4E7EC] bg-[#F8FAFC] font-mono text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-[#475569] mb-1">
                      {activeDoc.docType === 'quotation' ? 'صالح حتى' : 'تاريخ الاستحقاق'}
                    </label>
                    <input
                      type="date"
                      dir="ltr"
                      value={activeDoc.dueDate}
                      onChange={(e) =>
                        setActiveDoc((prev) => ({ ...prev, dueDate: e.target.value }))
                      }
                      className="w-full h-10 px-2.5 rounded-lg border border-[#E4E7EC] bg-[#F8FAFC] font-mono text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-[#475569] mb-1">العملة</label>
                    <select
                      value={activeDoc.currency}
                      onChange={(e) =>
                        setActiveDoc((prev) => ({
                          ...prev,
                          currency: e.target.value as CurrencyCode,
                        }))
                      }
                      className="w-full h-10 px-2.5 rounded-lg border border-[#E4E7EC] bg-[#F8FAFC] text-xs font-medium"
                    >
                      {(Object.keys(CURRENCY_META) as CurrencyCode[]).map((code) => (
                        <option key={code} value={code}>
                          {CURRENCY_META[code].label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs text-[#475569] mb-1">لغة الفاتورة</label>
                    <select
                      value={activeDoc.language}
                      onChange={(e) =>
                        setActiveDoc((prev) => ({
                          ...prev,
                          language: e.target.value as InvoiceLanguage,
                        }))
                      }
                      className="w-full h-10 px-2.5 rounded-lg border border-[#E4E7EC] bg-[#F8FAFC] text-xs font-medium"
                    >
                      <option value="bilingual">ثنائية اللغة (عربي/EN)</option>
                      <option value="ar">العربية فقط</option>
                      <option value="en">English Only</option>
                    </select>
                  </div>
                </div>

                {activeDoc.status === 'partial' && (
                  <div className="pt-2 border-t border-[#F1F5F9] flex items-center justify-between gap-4">
                    <label className="text-xs font-medium text-[#1D4ED8]">
                      المبلغ المدفوع مقدماً ({CURRENCY_META[activeDoc.currency].symbolAr}):
                    </label>
                    <input
                      type="number"
                      min={0}
                      step="any"
                      dir="ltr"
                      value={activeDoc.paidAmount}
                      onChange={(e) =>
                        setActiveDoc((prev) => ({
                          ...prev,
                          paidAmount: Math.max(0, Number(e.target.value) || 0),
                        }))
                      }
                      className="w-40 h-9 px-3 rounded-lg border border-[#BFDBFE] bg-[#EFF6FF] font-mono text-xs text-[#0F172A] tabular-nums"
                    />
                  </div>
                )}
              </div>

              {/* Client Information */}
              <div className="bg-white border border-[#E4E7EC] rounded-2xl p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="font-display text-sm font-bold text-[#0F172A]">
                    بيانات العميل
                  </h2>
                  <div className="flex items-center gap-2">
                    <select
                      defaultValue=""
                      onChange={(e) => {
                        if (e.target.value) handleSelectClientFromCrm(e.target.value);
                        e.target.value = '';
                      }}
                      className="h-8 px-2.5 rounded-lg border border-[#E4E7EC] bg-[#F8FAFC] text-xs text-[#334155]"
                    >
                      <option value="">استيراد عميل محفوظ...</option>
                      {clients.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.company || c.name}
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      onClick={handleSaveActiveClientToCrm}
                      className="inline-flex items-center gap-1 h-8 px-2.5 rounded-lg border border-[#E4E7EC] hover:bg-[#F8FAFC] text-xs text-[#2563EB] font-medium"
                    >
                      <UserPlus className="w-3.5 h-3.5" />
                      <span>حفظ في الدفتر</span>
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input
                    type="text"
                    value={activeDoc.client.company}
                    onChange={(e) =>
                      setActiveDoc((prev) => ({
                        ...prev,
                        client: { ...prev.client, company: e.target.value },
                      }))
                    }
                    placeholder="اسم الشركة أو المؤسسة"
                    className="h-10 px-3 rounded-lg border border-[#E4E7EC] bg-[#F8FAFC] text-xs text-[#0F172A]"
                  />
                  <input
                    type="text"
                    value={activeDoc.client.name}
                    onChange={(e) =>
                      setActiveDoc((prev) => ({
                        ...prev,
                        client: { ...prev.client, name: e.target.value },
                      }))
                    }
                    placeholder="اسم الشخص المسؤول"
                    className="h-10 px-3 rounded-lg border border-[#E4E7EC] bg-[#F8FAFC] text-xs text-[#0F172A]"
                  />
                  <input
                    type="text"
                    dir="ltr"
                    value={activeDoc.client.vatNumber}
                    onChange={(e) =>
                      setActiveDoc((prev) => ({
                        ...prev,
                        client: { ...prev.client, vatNumber: e.target.value },
                      }))
                    }
                    placeholder="الرقم الضريبي للعميل (VAT)"
                    className="h-10 px-3 rounded-lg border border-[#E4E7EC] bg-[#F8FAFC] font-mono text-xs text-[#0F172A]"
                  />
                  <input
                    type="text"
                    dir="ltr"
                    value={activeDoc.client.phone}
                    onChange={(e) =>
                      setActiveDoc((prev) => ({
                        ...prev,
                        client: { ...prev.client, phone: e.target.value },
                      }))
                    }
                    placeholder="رقم الهاتف"
                    className="h-10 px-3 rounded-lg border border-[#E4E7EC] bg-[#F8FAFC] font-mono text-xs text-[#0F172A]"
                  />
                  <input
                    type="email"
                    dir="ltr"
                    value={activeDoc.client.email}
                    onChange={(e) =>
                      setActiveDoc((prev) => ({
                        ...prev,
                        client: { ...prev.client, email: e.target.value },
                      }))
                    }
                    placeholder="البريد الإلكتروني"
                    className="h-10 px-3 rounded-lg border border-[#E4E7EC] bg-[#F8FAFC] font-mono text-xs text-[#0F172A]"
                  />
                  <input
                    type="text"
                    value={activeDoc.client.address}
                    onChange={(e) =>
                      setActiveDoc((prev) => ({
                        ...prev,
                        client: { ...prev.client, address: e.target.value },
                      }))
                    }
                    placeholder="العنوان"
                    className="h-10 px-3 rounded-lg border border-[#E4E7EC] bg-[#F8FAFC] text-xs text-[#0F172A]"
                  />
                </div>
              </div>

              {/* Line Items Editor */}
              <div className="bg-white border border-[#E4E7EC] rounded-2xl p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="font-display text-sm font-bold text-[#0F172A]">
                    البنود والخدمات ({activeDoc.items.length})
                  </h2>
                  <div className="flex items-center gap-2">
                    <select
                      defaultValue=""
                      onChange={(e) => {
                        if (e.target.value) handleAddItemFromService(e.target.value);
                        e.target.value = '';
                      }}
                      className="h-8 px-2.5 rounded-lg border border-[#E4E7EC] bg-[#F8FAFC] text-xs text-[#334155]"
                    >
                      <option value="">إضافة من الكتالوج...</option>
                      {services.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.title} ({s.unitPrice})
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      onClick={handleAddEmptyItem}
                      className="inline-flex items-center gap-1 h-8 px-3 rounded-lg bg-[#0F172A] hover:bg-[#2563EB] text-white text-xs font-medium transition-colors"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>بند جديد</span>
                    </button>
                  </div>
                </div>

                <div className="space-y-3">
                  {activeDoc.items.map((item, idx) => {
                    const line = computeLineTotals(item);
                    return (
                      <div
                        key={item.id}
                        className="p-3.5 rounded-xl border border-[#E4E7EC] bg-[#F8FAFC] space-y-3"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono text-xs font-semibold text-[#64748B] tabular-nums">
                            #{idx + 1}
                          </span>
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-xs font-bold text-[#0F172A] tabular-nums ltr-num">
                              {formatMoney(line.total, activeDoc.currency)}{' '}
                              {CURRENCY_META[activeDoc.currency].symbolAr}
                            </span>
                            <button
                              type="button"
                              onClick={() => handleDuplicateItem(item)}
                              title="تكرار البند"
                              className="p-1.5 rounded-md text-[#64748B] hover:text-[#2563EB] hover:bg-white"
                            >
                              <Copy className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleRemoveItem(item.id)}
                              disabled={activeDoc.items.length <= 1}
                              title="حذف البند"
                              className="p-1.5 rounded-md text-[#64748B] hover:text-[#DC2626] hover:bg-white disabled:opacity-40"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>

                        <input
                          type="text"
                          value={item.description}
                          onChange={(e) =>
                            handleUpdateItem(item.id, { description: e.target.value })
                          }
                          placeholder="وصف الخدمة أو المنتج"
                          className="w-full h-9 px-3 rounded-lg border border-[#E4E7EC] bg-white text-xs text-[#0F172A]"
                        />

                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                          <div>
                            <label className="block text-[11px] text-[#64748B] mb-1">الكمية</label>
                            <input
                              type="number"
                              min={0}
                              step="any"
                              dir="ltr"
                              value={item.quantity}
                              onChange={(e) =>
                                handleUpdateItem(item.id, {
                                  quantity: Math.max(0, Number(e.target.value) || 0),
                                })
                              }
                              className="w-full h-9 px-2.5 rounded-lg border border-[#E4E7EC] bg-white font-mono text-xs tabular-nums"
                            />
                          </div>
                          <div>
                            <label className="block text-[11px] text-[#64748B] mb-1">
                              سعر الوحدة
                            </label>
                            <input
                              type="number"
                              min={0}
                              step="any"
                              dir="ltr"
                              value={item.unitPrice}
                              onChange={(e) =>
                                handleUpdateItem(item.id, {
                                  unitPrice: Math.max(0, Number(e.target.value) || 0),
                                })
                              }
                              className="w-full h-9 px-2.5 rounded-lg border border-[#E4E7EC] bg-white font-mono text-xs tabular-nums"
                            />
                          </div>
                          <div>
                            <label className="block text-[11px] text-[#64748B] mb-1">
                              الخصم %
                            </label>
                            <input
                              type="number"
                              min={0}
                              max={100}
                              step="any"
                              dir="ltr"
                              value={item.discountPercent}
                              onChange={(e) =>
                                handleUpdateItem(item.id, {
                                  discountPercent: Math.min(
                                    100,
                                    Math.max(0, Number(e.target.value) || 0)
                                  ),
                                })
                              }
                              className="w-full h-9 px-2.5 rounded-lg border border-[#E4E7EC] bg-white font-mono text-xs tabular-nums"
                            />
                          </div>
                          <div>
                            <label className="block text-[11px] text-[#64748B] mb-1">
                              الضريبة %
                            </label>
                            <input
                              type="number"
                              min={0}
                              max={100}
                              step="any"
                              dir="ltr"
                              value={item.taxRate}
                              onChange={(e) =>
                                handleUpdateItem(item.id, {
                                  taxRate: Math.max(0, Number(e.target.value) || 0),
                                })
                              }
                              className="w-full h-9 px-2.5 rounded-lg border border-[#E4E7EC] bg-white font-mono text-xs tabular-nums"
                            />
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Notes & Bank Toggle */}
              <div className="bg-white border border-[#E4E7EC] rounded-2xl p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <label className="font-display text-sm font-bold text-[#0F172A]">
                    ملاحظات وشروط الدفع
                  </label>
                  <label className="inline-flex items-center gap-2 text-xs text-[#334155] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={activeDoc.showBankDetails}
                      onChange={(e) =>
                        setActiveDoc((prev) => ({
                          ...prev,
                          showBankDetails: e.target.checked,
                        }))
                      }
                      className="rounded border-[#CBD5E1]"
                    />
                    <span>إظهار الحساب البنكي والآيبان</span>
                  </label>
                </div>
                <textarea
                  rows={3}
                  value={activeDoc.notes}
                  onChange={(e) =>
                    setActiveDoc((prev) => ({ ...prev, notes: e.target.value }))
                  }
                  placeholder="أدخل شروط السداد أو ملاحظات التسليم..."
                  className="w-full p-3 rounded-lg border border-[#E4E7EC] bg-[#F8FAFC] text-xs text-[#0F172A]"
                />
              </div>
            </div>

            {/* Right Sticky A4 Print Preview */}
            <div className="xl:col-span-6 xl:sticky xl:top-20">
              <InvoicePaper doc={activeDoc} company={company} />
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: LEDGER & FINANCIAL OVERVIEW */}
      {activeTab === 'ledger' && (
        <div className="no-print space-y-6">
          {/* Currency Scope + Backup Bar */}
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-2">
              <span className="text-xs font-medium text-[#475569]">عرض إحصائيات عملة:</span>
              <select
                value={kpiCurrency}
                onChange={(e) => setKpiCurrency(e.target.value as CurrencyCode)}
                className="h-9 px-3 rounded-lg border border-[#E4E7EC] bg-white text-xs font-semibold text-[#0F172A]"
              >
                {(Object.keys(CURRENCY_META) as CurrencyCode[]).map((code) => (
                  <option key={code} value={code}>
                    {CURRENCY_META[code].label}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleExportLedgerCsv}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#E4E7EC] bg-white hover:bg-[#F8FAFC] text-xs font-medium text-[#0F172A]"
              >
                <FileSpreadsheet className="w-4 h-4 text-[#047857]" />
                <span>تصدير السجل CSV</span>
              </button>
              <button
                type="button"
                onClick={handleExportFullBackup}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#E4E7EC] bg-white hover:bg-[#F8FAFC] text-xs font-medium text-[#0F172A]"
              >
                <Download className="w-4 h-4 text-[#2563EB]" />
                <span>نسخة احتياطية JSON</span>
              </button>
              <label className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#E4E7EC] bg-white hover:bg-[#F8FAFC] text-xs font-medium text-[#0F172A] cursor-pointer">
                <Upload className="w-4 h-4 text-[#475569]" />
                <span>استعادة نسخة</span>
                <input
                  type="file"
                  accept="application/json,.json"
                  onChange={handleImportBackup}
                  className="hidden"
                />
              </label>
            </div>
          </div>

          {/* 4 KPI Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white border border-[#E4E7EC] rounded-2xl p-5">
              <div className="flex items-center justify-between text-xs text-[#475569]">
                <span>إجمالي الفواتير الصادرة</span>
                <FileText className="w-4 h-4 text-[#2563EB]" />
              </div>
              <div className="mt-3 font-mono text-2xl font-bold text-[#0F172A] tabular-nums ltr-num">
                {formatMoney(kpiStats.billedTotal, kpiCurrency)}{' '}
                <span className="text-sm font-sans text-[#64748B]">{kpiMeta.symbolAr}</span>
              </div>
              <div className="mt-1.5 text-xs text-[#64748B] tabular-nums">
                {kpiStats.invoiceCount} فاتورة · {kpiStats.quoteCount} عرض سعر
              </div>
            </div>

            <div className="bg-white border border-[#E4E7EC] rounded-2xl p-5">
              <div className="flex items-center justify-between text-xs text-[#475569]">
                <span>المبالغ المحصلة فعلياً</span>
                <CheckCircle2 className="w-4 h-4 text-[#047857]" />
              </div>
              <div className="mt-3 font-mono text-2xl font-bold text-[#047857] tabular-nums ltr-num">
                {formatMoney(kpiStats.collectedTotal, kpiCurrency)}{' '}
                <span className="text-sm font-sans text-[#64748B]">{kpiMeta.symbolAr}</span>
              </div>
              <div className="mt-1.5 text-xs text-[#64748B]">تشمل الدفعات الجزئية المستلمة</div>
            </div>

            <div className="bg-white border border-[#E4E7EC] rounded-2xl p-5">
              <div className="flex items-center justify-between text-xs text-[#475569]">
                <span>المستحقات المعلقة</span>
                <Wallet className="w-4 h-4 text-[#B45309]" />
              </div>
              <div className="mt-3 font-mono text-2xl font-bold text-[#B45309] tabular-nums ltr-num">
                {formatMoney(kpiStats.outstandingTotal, kpiCurrency)}{' '}
                <span className="text-sm font-sans text-[#64748B]">{kpiMeta.symbolAr}</span>
              </div>
              <div className="mt-1.5 text-xs text-[#64748B]">رصيد متبقي قيد التحصيل</div>
            </div>

            <div className="bg-white border border-[#E4E7EC] rounded-2xl p-5">
              <div className="flex items-center justify-between text-xs text-[#475569]">
                <span>إجمالي ضريبة القيمة المضافة</span>
                <Landmark className="w-4 h-4 text-[#0F172A]" />
              </div>
              <div className="mt-3 font-mono text-2xl font-bold text-[#0F172A] tabular-nums ltr-num">
                {formatMoney(kpiStats.vatTotal, kpiCurrency)}{' '}
                <span className="text-sm font-sans text-[#64748B]">{kpiMeta.symbolAr}</span>
              </div>
              <div className="mt-1.5 text-xs text-[#64748B]">محسوبة وفق بنود الفواتير الضريبية</div>
            </div>
          </div>

          {/* Search & Filters */}
          <div className="bg-white border border-[#E4E7EC] rounded-2xl p-4 flex flex-col md:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-[#64748B] absolute right-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={ledgerSearch}
                onChange={(e) => setLedgerSearch(e.target.value)}
                placeholder="ابحث برقم الفاتورة أو اسم العميل أو المنشأة..."
                className="w-full h-10 pr-10 pl-3 rounded-lg border border-[#E4E7EC] bg-[#F8FAFC] text-xs sm:text-sm"
              />
            </div>

            <select
              value={ledgerTypeFilter}
              onChange={(e) => setLedgerTypeFilter(e.target.value as 'all' | InvoiceDocType)}
              className="h-10 px-3 rounded-lg border border-[#E4E7EC] bg-[#F8FAFC] text-xs font-medium"
            >
              <option value="all">جميع أنواع المستندات</option>
              <option value="tax_invoice">فاتورة ضريبية</option>
              <option value="simplified">فاتورة مبسطة</option>
              <option value="quotation">عرض سعر</option>
            </select>

            <select
              value={ledgerStatusFilter}
              onChange={(e) => setLedgerStatusFilter(e.target.value as 'all' | InvoiceStatus)}
              className="h-10 px-3 rounded-lg border border-[#E4E7EC] bg-[#F8FAFC] text-xs font-medium"
            >
              <option value="all">جميع الحالات</option>
              <option value="draft">مسودة</option>
              <option value="pending">بانتظار السداد</option>
              <option value="partial">مدفوعة جزئياً</option>
              <option value="paid">مدفوعة بالكامل</option>
              <option value="overdue">متأخرة السداد</option>
            </select>
          </div>

          {/* Ledger Table */}
          <div className="bg-white border border-[#E4E7EC] rounded-2xl overflow-hidden">
            {filteredLedger.length === 0 ? (
              <div className="p-12 text-center space-y-2">
                <div className="font-display text-base font-bold text-[#0F172A]">
                  لا توجد مستندات مطابقة للبحث
                </div>
                <p className="text-xs text-[#64748B]">
                  جرّب تغيير الفلاتر أو إنشاء فاتورة جديدة من الأعلى.
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-right text-xs sm:text-sm">
                  <thead className="bg-[#F8FAFC] border-b border-[#E4E7EC] text-[#475569]">
                    <tr>
                      <th className="py-3.5 px-4 font-semibold">المستند</th>
                      <th className="py-3.5 px-4 font-semibold">العميل</th>
                      <th className="py-3.5 px-4 font-semibold">التاريخ</th>
                      <th className="py-3.5 px-4 font-semibold">الإجمالي</th>
                      <th className="py-3.5 px-4 font-semibold">الحالة</th>
                      <th className="py-3.5 px-4 font-semibold">الإجراءات</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E4E7EC]">
                    {filteredLedger.map((doc) => {
                      const tot = computeInvoiceTotals(doc);
                      const statusInfo = STATUS_LABELS[doc.status];
                      const typeLabel =
                        doc.docType === 'quotation'
                          ? 'عرض سعر'
                          : doc.docType === 'simplified'
                            ? 'فاتورة مبسطة'
                            : 'فاتورة ضريبية';
                      return (
                        <tr key={doc.id} className="hover:bg-[#F8FAFC]/70 transition-colors">
                          <td className="py-3.5 px-4">
                            <div className="font-mono font-bold text-[#0F172A] ltr-num">
                              {doc.number}
                            </div>
                            <div className="text-[11px] text-[#64748B] mt-0.5">{typeLabel}</div>
                          </td>
                          <td className="py-3.5 px-4">
                            <div className="font-semibold text-[#0F172A]">
                              {doc.client.company || doc.client.name || 'عميل نقدي'}
                            </div>
                            {doc.client.company && doc.client.name && (
                              <div className="text-[11px] text-[#64748B]">{doc.client.name}</div>
                            )}
                          </td>
                          <td className="py-3.5 px-4 font-mono text-xs text-[#475569] tabular-nums ltr-num">
                            <div>{doc.issueDate}</div>
                            <div className="text-[11px] text-[#94A3B8]">→ {doc.dueDate}</div>
                          </td>
                          <td className="py-3.5 px-4">
                            <div className="font-mono font-bold text-[#0F172A] tabular-nums ltr-num">
                              {formatMoney(tot.grandTotal, doc.currency)}{' '}
                              {CURRENCY_META[doc.currency].symbolAr}
                            </div>
                            {tot.balanceDue > 0 && doc.docType !== 'quotation' && (
                              <div className="text-[11px] font-mono text-[#B45309] tabular-nums">
                                متبقي: {formatMoney(tot.balanceDue, doc.currency)}
                              </div>
                            )}
                          </td>
                          <td className="py-3.5 px-4">
                            <span
                              className={`inline-block px-2 py-0.5 rounded-md text-[11px] font-semibold ${statusInfo.bgClass} ${statusInfo.textClass}`}
                            >
                              {statusInfo.label}
                            </span>
                          </td>
                          <td className="py-3.5 px-4">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => {
                                  setActiveDoc(doc);
                                  setActiveTab('editor');
                                }}
                                className="px-2.5 py-1.5 rounded-md bg-[#0F172A] hover:bg-[#2563EB] text-white text-xs font-medium transition-colors"
                              >
                                فتح
                              </button>

                              {doc.docType === 'quotation' ? (
                                <button
                                  type="button"
                                  onClick={() => handleConvertQuoteToInvoice(doc)}
                                  className="px-2.5 py-1.5 rounded-md border border-[#BFDBFE] bg-[#EFF6FF] hover:bg-[#DBEAFE] text-[#1D4ED8] text-xs font-medium"
                                >
                                  تحويل لفاتورة
                                </button>
                              ) : (
                                doc.status !== 'paid' && (
                                  <button
                                    type="button"
                                    onClick={() => handleMarkPaid(doc.id)}
                                    className="px-2.5 py-1.5 rounded-md border border-[#A7F3D0] bg-[#ECFDF5] hover:bg-[#D1FAE5] text-[#047857] text-xs font-medium"
                                  >
                                    تم السداد
                                  </button>
                                )
                              )}

                              <button
                                type="button"
                                onClick={() => {
                                  setActiveDoc(doc);
                                  setActiveTab('editor');
                                  setTimeout(() => window.print(), 140);
                                }}
                                title="طباعة"
                                className="p-1.5 rounded-md border border-[#E4E7EC] text-[#475569] hover:text-[#0F172A]"
                              >
                                <Printer className="w-3.5 h-3.5" />
                              </button>

                              <button
                                type="button"
                                onClick={() => handleDeleteDoc(doc.id)}
                                title="حذف"
                                className="p-1.5 rounded-md border border-[#E4E7EC] text-[#64748B] hover:text-[#DC2626]"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 3: CLIENT CRM & SERVICE PRESETS */}
      {activeTab === 'crm' && (
        <div className="no-print grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Clients Directory */}
          <div className="bg-white border border-[#E4E7EC] rounded-2xl p-6 space-y-5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Users className="w-5 h-5 text-[#2563EB]" />
                <h2 className="font-display text-lg font-bold text-[#0F172A]">
                  دفتر العملاء ({clients.length})
                </h2>
              </div>
            </div>

            <form onSubmit={handleAddClient} className="p-4 rounded-xl bg-[#F8FAFC] border border-[#E4E7EC] space-y-3">
              <div className="text-xs font-semibold text-[#0F172A]">إضافة عميل جديد</div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <input
                  type="text"
                  value={newClient.company}
                  onChange={(e) => setNewClient((p) => ({ ...p, company: e.target.value }))}
                  placeholder="اسم المنشأة / الشركة"
                  className="h-9 px-3 rounded-lg border border-[#E4E7EC] bg-white text-xs"
                />
                <input
                  type="text"
                  value={newClient.name}
                  onChange={(e) => setNewClient((p) => ({ ...p, name: e.target.value }))}
                  placeholder="اسم العميل"
                  className="h-9 px-3 rounded-lg border border-[#E4E7EC] bg-white text-xs"
                />
                <input
                  type="text"
                  dir="ltr"
                  value={newClient.vatNumber}
                  onChange={(e) => setNewClient((p) => ({ ...p, vatNumber: e.target.value }))}
                  placeholder="الرقم الضريبي"
                  className="h-9 px-3 rounded-lg border border-[#E4E7EC] bg-white font-mono text-xs"
                />
                <input
                  type="text"
                  dir="ltr"
                  value={newClient.phone}
                  onChange={(e) => setNewClient((p) => ({ ...p, phone: e.target.value }))}
                  placeholder="الهاتف"
                  className="h-9 px-3 rounded-lg border border-[#E4E7EC] bg-white font-mono text-xs"
                />
                <input
                  type="email"
                  dir="ltr"
                  value={newClient.email}
                  onChange={(e) => setNewClient((p) => ({ ...p, email: e.target.value }))}
                  placeholder="البريد الإلكتروني"
                  className="h-9 px-3 rounded-lg border border-[#E4E7EC] bg-white font-mono text-xs"
                />
                <input
                  type="text"
                  value={newClient.address}
                  onChange={(e) => setNewClient((p) => ({ ...p, address: e.target.value }))}
                  placeholder="العنوان"
                  className="h-9 px-3 rounded-lg border border-[#E4E7EC] bg-white text-xs"
                />
              </div>
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#0F172A] hover:bg-[#2563EB] text-white text-xs font-semibold transition-colors"
              >
                <UserPlus className="w-3.5 h-3.5" />
                <span>حفظ العميل</span>
              </button>
            </form>

            <div className="space-y-3">
              {clients.map((cli) => (
                <div
                  key={cli.id}
                  className="p-4 rounded-xl border border-[#E4E7EC] flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="space-y-1">
                    <div className="font-display text-sm font-bold text-[#0F172A]">
                      {cli.company || cli.name}
                    </div>
                    <div className="text-xs text-[#475569]">
                      {cli.name} {cli.vatNumber ? `· VAT ${cli.vatNumber}` : ''}
                    </div>
                    <div className="font-mono text-[11px] text-[#64748B] ltr-num">
                      {cli.phone} {cli.email ? `· ${cli.email}` : ''}
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        setActiveDoc(makeEmptyDoc('tax_invoice', company, documents, cli));
                        setActiveTab('editor');
                        onNotify(`تم فتح فاتورة جديدة للعميل ${cli.company || cli.name}`);
                      }}
                      className="px-3 py-1.5 rounded-lg bg-[#EFF6FF] hover:bg-[#DBEAFE] text-[#1D4ED8] text-xs font-semibold"
                    >
                      إصدار فاتورة
                    </button>
                    <button
                      type="button"
                      onClick={() => setClients((prev) => prev.filter((c) => c.id !== cli.id))}
                      className="p-1.5 rounded-lg border border-[#E4E7EC] text-[#64748B] hover:text-[#DC2626]"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Service Presets Catalog */}
          <div className="bg-white border border-[#E4E7EC] rounded-2xl p-6 space-y-5">
            <div className="flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-[#2563EB]" />
              <h2 className="font-display text-lg font-bold text-[#0F172A]">
                كتالوج الخدمات والمنتجات ({services.length})
              </h2>
            </div>

            <form onSubmit={handleAddService} className="p-4 rounded-xl bg-[#F8FAFC] border border-[#E4E7EC] space-y-3">
              <div className="text-xs font-semibold text-[#0F172A]">إضافة خدمة جاهزة للإدراج السريع</div>
              <input
                type="text"
                value={newService.title}
                onChange={(e) => setNewService((p) => ({ ...p, title: e.target.value }))}
                placeholder="اسم الخدمة أو المنتج"
                className="w-full h-9 px-3 rounded-lg border border-[#E4E7EC] bg-white text-xs"
              />
              <input
                type="text"
                value={newService.description}
                onChange={(e) => setNewService((p) => ({ ...p, description: e.target.value }))}
                placeholder="وصف مختصر (اختياري)"
                className="w-full h-9 px-3 rounded-lg border border-[#E4E7EC] bg-white text-xs"
              />
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-[11px] text-[#64748B] mb-1">السعر الافتراضي</label>
                  <input
                    type="number"
                    min={0}
                    step="any"
                    dir="ltr"
                    value={newService.unitPrice}
                    onChange={(e) =>
                      setNewService((p) => ({ ...p, unitPrice: Number(e.target.value) || 0 }))
                    }
                    className="w-full h-9 px-3 rounded-lg border border-[#E4E7EC] bg-white font-mono text-xs tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-[#64748B] mb-1">نسبة الضريبة %</label>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    step="any"
                    dir="ltr"
                    value={newService.taxRate}
                    onChange={(e) =>
                      setNewService((p) => ({ ...p, taxRate: Number(e.target.value) || 0 }))
                    }
                    className="w-full h-9 px-3 rounded-lg border border-[#E4E7EC] bg-white font-mono text-xs tabular-nums"
                  />
                </div>
              </div>
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#0F172A] hover:bg-[#2563EB] text-white text-xs font-semibold transition-colors"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>إضافة للكتالوج</span>
              </button>
            </form>

            <div className="space-y-3">
              {services.map((srv) => (
                <div
                  key={srv.id}
                  className="p-4 rounded-xl border border-[#E4E7EC] flex items-center justify-between gap-3"
                >
                  <div className="space-y-1">
                    <div className="font-display text-sm font-bold text-[#0F172A]">
                      {srv.title}
                    </div>
                    {srv.description && (
                      <div className="text-xs text-[#64748B]">{srv.description}</div>
                    )}
                    <div className="font-mono text-xs text-[#2563EB] font-semibold tabular-nums ltr-num">
                      {srv.unitPrice.toLocaleString('en-US')} · ضريبة {srv.taxRate}%
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        handleAddItemFromService(srv.id);
                        setActiveTab('editor');
                        onNotify(`تم إدراج "${srv.title}" في الفاتورة الحالية`);
                      }}
                      className="px-3 py-1.5 rounded-lg border border-[#E4E7EC] hover:bg-[#F8FAFC] text-xs font-medium text-[#0F172A]"
                    >
                      إدراج بالفاتورة
                    </button>
                    <button
                      type="button"
                      onClick={() => setServices((prev) => prev.filter((s) => s.id !== srv.id))}
                      className="p-1.5 rounded-lg border border-[#E4E7EC] text-[#64748B] hover:text-[#DC2626]"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: BRANDING SETTINGS + COMMERCIAL SAAS PLANS */}
      {activeTab === 'branding' && (
        <div className="no-print space-y-8">
          {/* Company Profile Settings */}
          <div className="bg-white border border-[#E4E7EC] rounded-2xl p-6 sm:p-8 space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#F1F5F9] pb-4">
              <div className="flex items-center gap-2.5">
                <Building2 className="w-5 h-5 text-[#2563EB]" />
                <div>
                  <h2 className="font-display text-lg font-bold text-[#0F172A]">
                    هوية المنشأة والبيانات الضريبية والبنكية
                  </h2>
                  <p className="text-xs text-[#64748B]">
                    تنعكس هذه البيانات مباشرة على ترويسة الفواتير ورمز QR المشفّر
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  setCompany(DEFAULT_COMPANY_PROFILE);
                  onNotify('تمت استعادة البيانات الافتراضية للمنشأة');
                }}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#E4E7EC] text-xs text-[#475569] hover:text-[#0F172A]"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>إعادة الضبط</span>
              </button>
            </div>

            {/* Logo & Accent Color */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-center bg-[#F8FAFC] border border-[#E4E7EC] rounded-xl p-5">
              <div className="flex items-center gap-4">
                <div className="w-20 h-20 rounded-xl border border-[#E4E7EC] bg-white flex items-center justify-center overflow-hidden shrink-0">
                  {company.logoDataUrl ? (
                    <img
                      src={company.logoDataUrl}
                      alt="Logo"
                      className="w-full h-full object-contain p-1.5"
                    />
                  ) : (
                    <span className="text-xs text-[#94A3B8]">بدون شعار</span>
                  )}
                </div>
                <div className="space-y-2">
                  <div className="text-xs font-semibold text-[#0F172A]">شعار الشركة / المتجر</div>
                  <div className="flex flex-wrap items-center gap-2">
                    <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0F172A] hover:bg-[#2563EB] text-white text-xs font-medium cursor-pointer transition-colors">
                      <Upload className="w-3.5 h-3.5" />
                      <span>رفع شعار (PNG/JPG/SVG)</span>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleLogoUpload}
                        className="hidden"
                      />
                    </label>
                    {company.logoDataUrl && (
                      <button
                        type="button"
                        onClick={() => setCompany((p) => ({ ...p, logoDataUrl: undefined }))}
                        className="px-2.5 py-1.5 rounded-lg border border-[#E4E7EC] bg-white text-xs text-[#DC2626]"
                      >
                        إزالة
                      </button>
                    )}
                  </div>
                </div>
              </div>

              <div className="space-y-2">
                <div className="text-xs font-semibold text-[#0F172A]">لون الهوية الرسمي للفاتورة</div>
                <div className="flex flex-wrap items-center gap-2.5">
                  {ACCENT_SWATCHES.map((hex) => (
                    <button
                      key={hex}
                      type="button"
                      onClick={() => setCompany((p) => ({ ...p, accentColor: hex }))}
                      style={{ backgroundColor: hex }}
                      aria-label={hex}
                      className={`w-8 h-8 rounded-lg transition-transform ${
                        company.accentColor === hex
                          ? 'ring-2 ring-offset-2 ring-[#0F172A] scale-105'
                          : ''
                      }`}
                    />
                  ))}
                  <input
                    type="color"
                    value={company.accentColor}
                    onChange={(e) =>
                      setCompany((p) => ({ ...p, accentColor: e.target.value }))
                    }
                    className="w-9 h-8 rounded border border-[#E4E7EC] cursor-pointer"
                  />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-[#475569] mb-1">
                  اسم المنشأة (عربي)
                </label>
                <input
                  type="text"
                  value={company.name}
                  onChange={(e) => setCompany((p) => ({ ...p, name: e.target.value }))}
                  className="w-full h-10 px-3 rounded-lg border border-[#E4E7EC] bg-[#F8FAFC] text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#475569] mb-1">
                  اسم المنشأة (إنجليزي)
                </label>
                <input
                  type="text"
                  dir="ltr"
                  value={company.englishName}
                  onChange={(e) => setCompany((p) => ({ ...p, englishName: e.target.value }))}
                  className="w-full h-10 px-3 rounded-lg border border-[#E4E7EC] bg-[#F8FAFC] text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#475569] mb-1">
                  الرقم الضريبي (15 رقم لرمز ZATCA)
                </label>
                <input
                  type="text"
                  dir="ltr"
                  value={company.vatNumber}
                  onChange={(e) => setCompany((p) => ({ ...p, vatNumber: e.target.value }))}
                  className="w-full h-10 px-3 rounded-lg border border-[#E4E7EC] bg-[#F8FAFC] font-mono text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#475569] mb-1">
                  رقم السجل التجاري
                </label>
                <input
                  type="text"
                  dir="ltr"
                  value={company.crNumber}
                  onChange={(e) => setCompany((p) => ({ ...p, crNumber: e.target.value }))}
                  className="w-full h-10 px-3 rounded-lg border border-[#E4E7EC] bg-[#F8FAFC] font-mono text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#475569] mb-1">رقم الهاتف</label>
                <input
                  type="text"
                  dir="ltr"
                  value={company.phone}
                  onChange={(e) => setCompany((p) => ({ ...p, phone: e.target.value }))}
                  className="w-full h-10 px-3 rounded-lg border border-[#E4E7EC] bg-[#F8FAFC] font-mono text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#475569] mb-1">
                  البريد المالي
                </label>
                <input
                  type="email"
                  dir="ltr"
                  value={company.email}
                  onChange={(e) => setCompany((p) => ({ ...p, email: e.target.value }))}
                  className="w-full h-10 px-3 rounded-lg border border-[#E4E7EC] bg-[#F8FAFC] font-mono text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#475569] mb-1">اسم البنك</label>
                <input
                  type="text"
                  value={company.bankName}
                  onChange={(e) => setCompany((p) => ({ ...p, bankName: e.target.value }))}
                  className="w-full h-10 px-3 rounded-lg border border-[#E4E7EC] bg-[#F8FAFC] text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#475569] mb-1">
                  رقم الآيبان (IBAN)
                </label>
                <input
                  type="text"
                  dir="ltr"
                  value={company.iban}
                  onChange={(e) => setCompany((p) => ({ ...p, iban: e.target.value }))}
                  className="w-full h-10 px-3 rounded-lg border border-[#E4E7EC] bg-[#F8FAFC] font-mono text-sm"
                />
              </div>
              <div className="md:col-span-2 grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="md:col-span-2">
                  <label className="block text-xs font-medium text-[#475569] mb-1">
                    العنوان الوطني / المقر
                  </label>
                  <input
                    type="text"
                    value={company.address}
                    onChange={(e) => setCompany((p) => ({ ...p, address: e.target.value }))}
                    className="w-full h-10 px-3 rounded-lg border border-[#E4E7EC] bg-[#F8FAFC] text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#475569] mb-1">
                    نسبة الضريبة الافتراضية %
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    dir="ltr"
                    value={company.defaultTaxRate}
                    onChange={(e) =>
                      setCompany((p) => ({
                        ...p,
                        defaultTaxRate: Math.max(0, Number(e.target.value) || 0),
                      }))
                    }
                    className="w-full h-10 px-3 rounded-lg border border-[#E4E7EC] bg-[#F8FAFC] font-mono text-sm tabular-nums"
                  />
                </div>
              </div>
              <div className="md:col-span-2">
                <label className="block text-xs font-medium text-[#475569] mb-1">
                  تذييل الفاتورة الرسمي
                </label>
                <input
                  type="text"
                  value={company.footerNote}
                  onChange={(e) => setCompany((p) => ({ ...p, footerNote: e.target.value }))}
                  className="w-full h-10 px-3 rounded-lg border border-[#E4E7EC] bg-[#F8FAFC] text-sm"
                />
              </div>
            </div>
          </div>

          {/* Commercial SaaS Licensing Matrix */}
          <div className="space-y-4">
            <div>
              <p className="text-xs font-semibold text-[#2563EB] mb-1">
                التسعير التجاري المقترح للبيع كخدمة (SaaS)
              </p>
              <h2 className="font-display text-2xl font-bold text-[#0F172A]">
                باقات الترخيص والاشتراكات التجارية للمنتج
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="bg-white border border-[#E4E7EC] rounded-2xl p-6 flex flex-col justify-between space-y-6">
                <div className="space-y-3">
                  <div className="font-display text-base font-bold text-[#0F172A]">
                    للمستقلين والأفراد
                  </div>
                  <div className="flex items-baseline gap-1.5">
                    <span className="font-mono text-3xl font-bold text-[#0F172A] tabular-nums ltr-num">
                      0
                    </span>
                    <span className="text-xs text-[#64748B]">ر.س / شهرياً</span>
                  </div>
                  <p className="text-xs text-[#475569] leading-relaxed">
                    مثالية للمبرمجين والمصممين لإصدار فواتير سريعة من المتصفح.
                  </p>
                  <ul className="space-y-2 pt-2 text-xs text-[#334155]">
                    <li>· إصدار حتى 15 فاتورة وعرض سعر شهرياً</li>
                    <li>· رمز QR ضريبي متوافق مع ZATCA TLV</li>
                    <li>· تصدير A4 PDF ونسخ ملخص واتساب</li>
                  </ul>
                </div>
                <button
                  type="button"
                  onClick={() => handleCreatePlanInvoice('باقة المستقلين المجانية', 0)}
                  className="w-full py-2.5 rounded-xl border border-[#CBD5E1] bg-white hover:bg-[#F8FAFC] text-xs font-semibold text-[#0F172A]"
                >
                  معاينة فاتورة الباقة
                </button>
              </div>

              <div className="bg-[#0B0F19] text-white border-2 border-[#2563EB] rounded-2xl p-6 flex flex-col justify-between space-y-6">
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="font-display text-base font-bold text-white">
                      للشركات الصغيرة والمتاجر
                    </div>
                    <span className="text-[11px] font-semibold text-[#60A5FA]">الأكثر مبيعاً</span>
                  </div>
                  <div className="flex items-baseline gap-1.5">
                    <span className="font-mono text-3xl font-bold text-white tabular-nums ltr-num">
                      79
                    </span>
                    <span className="text-xs text-[#94A3B8]">ر.س / شهرياً (790 ر.س سنوياً)</span>
                  </div>
                  <p className="text-xs text-[#CBD5E1] leading-relaxed">
                    الحزمة التجارية الكاملة لإدارة المبيعات والعملاء والضرائب باحترافية.
                  </p>
                  <ul className="space-y-2 pt-2 text-xs text-[#E2E8F0]">
                    <li>· فواتير وعروض أسعار غير محدودة</li>
                    <li>· شعار وهوية بصرية مخصصة وتعدد العملات</li>
                    <li>· تحويل عروض الأسعار لفواتير بضغطة زر</li>
                    <li>· دفتر عملاء وخدمات + تقارير CSV وJSON</li>
                  </ul>
                </div>
                <button
                  type="button"
                  onClick={() => handleCreatePlanInvoice('باقة الشركات والمتاجر Pro', 79)}
                  className="w-full py-2.5 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] text-xs font-semibold text-white transition-colors"
                >
                  إصدار فاتورة اشتراك لهذه الباقة
                </button>
              </div>

              <div className="bg-white border border-[#E4E7EC] rounded-2xl p-6 flex flex-col justify-between space-y-6">
                <div className="space-y-3">
                  <div className="font-display text-base font-bold text-[#0F172A]">
                    للمكاتب المحاسبية والفرق
                  </div>
                  <div className="flex items-baseline gap-1.5">
                    <span className="font-mono text-3xl font-bold text-[#0F172A] tabular-nums ltr-num">
                      249
                    </span>
                    <span className="text-xs text-[#64748B]">ر.س / شهرياً</span>
                  </div>
                  <p className="text-xs text-[#475569] leading-relaxed">
                    مصممة للشركات متعددة الفروع ومكاتب المحاسبة والتكامل البرمجي.
                  </p>
                  <ul className="space-y-2 pt-2 text-xs text-[#334155]">
                    <li>· ملفات منشآت متعددة وفروع غير محدودة</li>
                    <li>· صلاحيات المحاسبين ومراجعة التدقيق المالي</li>
                    <li>· ربط API للأنظمة والمتاجر الإلكترونية</li>
                  </ul>
                </div>
                <button
                  type="button"
                  onClick={() => handleCreatePlanInvoice('باقة المكاتب المحاسبية Enterprise', 249)}
                  className="w-full py-2.5 rounded-xl bg-[#0F172A] hover:bg-[#2563EB] text-white text-xs font-semibold transition-colors"
                >
                  إصدار فاتورة اشتراك لهذه الباقة
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
