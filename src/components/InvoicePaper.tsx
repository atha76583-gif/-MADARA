import { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { CompanyProfile, InvoiceDocument } from '../types/invoice';
import { CURRENCY_META, computeInvoiceTotals, computeLineTotals, formatMoney } from '../utils/invoiceMath';
import { generateZatcaTlvBase64 } from '../utils/zatcaQr';

interface InvoicePaperProps {
  doc: InvoiceDocument;
  company: CompanyProfile;
}

export function InvoicePaper({ doc, company }: InvoicePaperProps) {
  const [qrDataUrl, setQrDataUrl] = useState('');
  const totals = computeInvoiceTotals(doc);
  const currencyMeta = CURRENCY_META[doc.currency];

  const isEnOnly = doc.language === 'en';
  const isBilingual = doc.language === 'bilingual';

  const docTitle =
    doc.docType === 'quotation'
      ? isEnOnly
        ? 'QUOTATION'
        : isBilingual
          ? 'عرض سعر / QUOTATION'
          : 'عرض سعر'
      : doc.docType === 'simplified'
        ? isEnOnly
          ? 'SIMPLIFIED TAX INVOICE'
          : isBilingual
            ? 'فاتورة ضريبية مبسطة / SIMPLIFIED INVOICE'
            : 'فاتورة ضريبية مبسطة'
        : isEnOnly
          ? 'TAX INVOICE'
          : isBilingual
            ? 'فاتورة ضريبية / TAX INVOICE'
            : 'فاتورة ضريبية';

  useEffect(() => {
    const tlvPayload = generateZatcaTlvBase64({
      sellerName: company.name,
      vatNumber: company.vatNumber,
      timestampIso: `${doc.issueDate}T12:00:00Z`,
      totalWithVat: totals.grandTotal.toFixed(2),
      vatTotal: totals.totalVat.toFixed(2),
    });

    QRCode.toDataURL(tlvPayload, {
      width: 180,
      margin: 1,
      errorCorrectionLevel: 'M',
      color: { dark: '#0F172A', light: '#FFFFFF' },
    })
      .then(setQrDataUrl)
      .catch(() => setQrDataUrl(''));
  }, [company.name, company.vatNumber, doc.issueDate, totals.grandTotal, totals.totalVat]);

  const currencyLabel = isEnOnly ? currencyMeta.symbolEn : currencyMeta.symbolAr;

  return (
    <div
      dir={isEnOnly ? 'ltr' : 'rtl'}
      className="invoice-print-sheet bg-white border border-[#E4E7EC] rounded-2xl p-6 sm:p-10 text-[#0F172A] shadow-sm space-y-8"
    >
      {/* Top Header: Seller Identity & Document Title + QR */}
      <div
        style={{ borderBottomColor: company.accentColor }}
        className="pb-6 border-b-2 flex flex-col sm:flex-row justify-between gap-6 items-start"
      >
        <div className="space-y-2 max-w-md">
          {company.logoDataUrl && (
            <img
              src={company.logoDataUrl}
              alt={company.name}
              className="h-14 w-auto object-contain mb-3"
            />
          )}
          <div className="font-display text-xl font-bold text-[#0F172A]">
            {isEnOnly ? company.englishName : company.name}
          </div>
          {isBilingual && company.englishName && (
            <div className="text-xs font-medium text-[#475569]">{company.englishName}</div>
          )}
          <div className="text-xs text-[#475569] space-y-1 pt-1">
            <div>{company.address}</div>
            <div className="font-mono ltr-num">
              VAT: {company.vatNumber || '—'} · CR: {company.crNumber || '—'}
            </div>
            <div className="font-mono ltr-num">
              {company.phone} · {company.email}
            </div>
          </div>
        </div>

        <div className="flex items-start gap-4 self-stretch sm:self-auto justify-between sm:justify-end">
          <div className={isEnOnly ? 'text-right' : 'text-left'}>
            <div
              style={{ color: company.accentColor }}
              className="font-display text-lg sm:text-xl font-bold"
            >
              {docTitle}
            </div>
            <div className="mt-2 space-y-1 text-xs text-[#334155]">
              <div>
                <span className="text-[#64748B]">
                  {isEnOnly ? 'Number: ' : 'الرقم: '}
                </span>
                <span className="font-mono font-bold text-[#0F172A] ltr-num">
                  {doc.number}
                </span>
              </div>
              <div>
                <span className="text-[#64748B]">
                  {isEnOnly ? 'Issue Date: ' : 'تاريخ الإصدار: '}
                </span>
                <span className="font-mono ltr-num">{doc.issueDate}</span>
              </div>
              <div>
                <span className="text-[#64748B]">
                  {doc.docType === 'quotation'
                    ? isEnOnly
                      ? 'Valid Until: '
                      : 'صالح حتى: '
                    : isEnOnly
                      ? 'Due Date: '
                      : 'تاريخ الاستحقاق: '}
                </span>
                <span className="font-mono ltr-num">{doc.dueDate}</span>
              </div>
            </div>
          </div>

          {qrDataUrl && (
            <div className="p-1.5 rounded-lg border border-[#E2E8F0] bg-white shrink-0">
              <img
                src={qrDataUrl}
                alt="TLV QR Code"
                className="w-20 h-20 object-contain"
              />
            </div>
          )}
        </div>
      </div>

      {/* Client Block */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl p-5">
        <div>
          <div className="text-[11px] font-semibold text-[#64748B] mb-1">
            {isEnOnly ? 'BILLED TO' : isBilingual ? 'موجهة إلى / BILLED TO' : 'بيانات العميل'}
          </div>
          <div className="font-display text-base font-bold text-[#0F172A]">
            {doc.client.company || doc.client.name || 'عميل نقدي'}
          </div>
          {doc.client.company && doc.client.name && (
            <div className="text-xs text-[#334155] mt-0.5">{doc.client.name}</div>
          )}
          <div className="text-xs text-[#475569] mt-1.5">{doc.client.address}</div>
        </div>

        <div className="text-xs text-[#475569] space-y-1 sm:text-left">
          {doc.client.vatNumber && (
            <div className="font-mono ltr-num">
              {isEnOnly ? 'Client VAT: ' : 'الرقم الضريبي للعميل: '}
              <span className="text-[#0F172A] font-semibold">{doc.client.vatNumber}</span>
            </div>
          )}
          {doc.client.phone && <div className="font-mono ltr-num">{doc.client.phone}</div>}
          {doc.client.email && <div className="font-mono ltr-num">{doc.client.email}</div>}
        </div>
      </div>

      {/* Line Items Table */}
      <div className="overflow-x-auto border border-[#E2E8F0] rounded-xl">
        <table className="w-full border-collapse text-xs sm:text-sm">
          <thead style={{ backgroundColor: company.accentColor }} className="text-white">
            <tr>
              <th className="py-3 px-3 font-semibold text-start">#</th>
              <th className="py-3 px-3 font-semibold text-start">
                {isEnOnly ? 'Description' : isBilingual ? 'الوصف / Description' : 'الوصف والبيان'}
              </th>
              <th className="py-3 px-3 font-semibold text-center">
                {isEnOnly ? 'Qty' : 'الكمية'}
              </th>
              <th className="py-3 px-3 font-semibold text-end">
                {isEnOnly ? 'Unit Price' : 'السعر'}
              </th>
              <th className="py-3 px-3 font-semibold text-center">
                {isEnOnly ? 'Disc %' : 'الخصم'}
              </th>
              <th className="py-3 px-3 font-semibold text-center">
                {isEnOnly ? 'VAT %' : 'الضريبة'}
              </th>
              <th className="py-3 px-3 font-semibold text-end">
                {isEnOnly ? 'Total' : 'الإجمالي'}
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E2E8F0]">
            {doc.items.map((item, idx) => {
              const line = computeLineTotals(item);
              return (
                <tr key={item.id} className="bg-white">
                  <td className="py-3 px-3 font-mono text-[#64748B] tabular-nums">
                    {idx + 1}
                  </td>
                  <td className="py-3 px-3 text-[#0F172A] font-medium">
                    {item.description || '—'}
                  </td>
                  <td className="py-3 px-3 text-center font-mono tabular-nums">
                    {item.quantity}
                  </td>
                  <td className="py-3 px-3 text-end font-mono tabular-nums ltr-num">
                    {formatMoney(item.unitPrice, doc.currency)}
                  </td>
                  <td className="py-3 px-3 text-center font-mono tabular-nums ltr-num">
                    {item.discountPercent > 0 ? `${item.discountPercent}%` : '—'}
                  </td>
                  <td className="py-3 px-3 text-center font-mono tabular-nums ltr-num">
                    {item.taxRate}%
                  </td>
                  <td className="py-3 px-3 text-end font-mono font-semibold text-[#0F172A] tabular-nums ltr-num">
                    {formatMoney(line.total, doc.currency)}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Totals & Bank Info */}
      <div className="grid grid-cols-1 sm:grid-cols-12 gap-6 items-start">
        <div className="sm:col-span-6 space-y-4">
          {doc.showBankDetails && company.iban && (
            <div className="p-4 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] text-xs space-y-1.5">
              <div className="font-semibold text-[#0F172A]">
                {isEnOnly ? 'Bank Transfer Details' : 'بيانات التحويل البنكي'}
              </div>
              <div className="text-[#475569]">{company.bankName}</div>
              <div className="font-mono text-[#0F172A] ltr-num break-all">
                IBAN: {company.iban}
              </div>
            </div>
          )}

          {doc.notes && (
            <div className="text-xs text-[#475569] leading-relaxed">
              <div className="font-semibold text-[#0F172A] mb-1">
                {isEnOnly ? 'Notes & Terms' : 'ملاحظات وشروط'}
              </div>
              <p>{doc.notes}</p>
            </div>
          )}
        </div>

        <div className="sm:col-span-6 bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl p-5 space-y-2.5 text-sm">
          <div className="flex justify-between text-[#475569]">
            <span>{isEnOnly ? 'Subtotal' : 'المجموع قبل الخصم'}</span>
            <span className="font-mono tabular-nums ltr-num">
              {formatMoney(totals.grossSubtotal, doc.currency)} {currencyLabel}
            </span>
          </div>

          {totals.totalDiscount > 0 && (
            <div className="flex justify-between text-[#B45309]">
              <span>{isEnOnly ? 'Discount' : 'إجمالي الخصم'}</span>
              <span className="font-mono tabular-nums ltr-num">
                -{formatMoney(totals.totalDiscount, doc.currency)} {currencyLabel}
              </span>
            </div>
          )}

          <div className="flex justify-between text-[#475569]">
            <span>{isEnOnly ? 'Taxable Amount' : 'المبلغ الخاضع للضريبة'}</span>
            <span className="font-mono tabular-nums ltr-num">
              {formatMoney(totals.netTaxable, doc.currency)} {currencyLabel}
            </span>
          </div>

          <div className="flex justify-between text-[#475569]">
            <span>{isEnOnly ? 'VAT Total' : 'ضريبة القيمة المضافة'}</span>
            <span className="font-mono tabular-nums ltr-num">
              {formatMoney(totals.totalVat, doc.currency)} {currencyLabel}
            </span>
          </div>

          <div
            style={{ borderTopColor: company.accentColor }}
            className="pt-3 border-t-2 flex justify-between items-baseline font-bold text-base text-[#0F172A]"
          >
            <span>{isEnOnly ? 'Grand Total' : 'الإجمالي المستحق'}</span>
            <span
              style={{ color: company.accentColor }}
              className="font-mono text-lg tabular-nums ltr-num"
            >
              {formatMoney(totals.grandTotal, doc.currency)} {currencyLabel}
            </span>
          </div>

          {totals.paid > 0 && totals.balanceDue > 0 && (
            <div className="pt-2 border-t border-[#E2E8F0] space-y-1 text-xs">
              <div className="flex justify-between text-[#047857]">
                <span>{isEnOnly ? 'Paid Amount' : 'المدفوع'}</span>
                <span className="font-mono tabular-nums ltr-num">
                  {formatMoney(totals.paid, doc.currency)} {currencyLabel}
                </span>
              </div>
              <div className="flex justify-between font-bold text-[#B91C1C]">
                <span>{isEnOnly ? 'Balance Due' : 'المتبقي للسداد'}</span>
                <span className="font-mono tabular-nums ltr-num">
                  {formatMoney(totals.balanceDue, doc.currency)} {currencyLabel}
                </span>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Footer Note */}
      {company.footerNote && (
        <div className="pt-5 border-t border-[#E2E8F0] text-center text-[11px] text-[#64748B]">
          {company.footerNote}
        </div>
      )}
    </div>
  );
}
