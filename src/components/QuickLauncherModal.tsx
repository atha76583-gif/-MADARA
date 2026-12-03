import { useMemo, useState } from 'react';
import { ArrowLeft, FileText, Search, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { SoftwareTool, ToolId } from '../types/tools';
import { ToolIcon } from './ToolIcon';

interface QuickLauncherModalProps {
  isOpen: boolean;
  onClose: () => void;
  tools: SoftwareTool[];
  onLaunchTool: (toolId: ToolId) => void;
  onOpenInvoices?: () => void;
}

export function QuickLauncherModal({
  isOpen,
  onClose,
  tools,
  onLaunchTool,
  onOpenInvoices,
}: QuickLauncherModalProps) {
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return tools;
    return tools.filter((t) =>
      `${t.name} ${t.englishName} ${t.tagline} ${t.categoryLabel}`
        .toLowerCase()
        .includes(q)
    );
  }, [query, tools]);

  const handleSelect = (id: ToolId) => {
    onLaunchTool(id);
    setQuery('');
    onClose();
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div
          className="fixed inset-0 z-50 flex items-start justify-center pt-16 sm:pt-24 px-4"
          role="dialog"
          aria-modal="true"
          aria-label="مشغل الأدوات السريع"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16 }}
            onClick={onClose}
            className="fixed inset-0 bg-[#0F172A]/45 backdrop-blur-[2px]"
          />

          <motion.div
            initial={{ opacity: 0, scale: 0.97, y: -10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97, y: -8 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            className="relative z-10 w-full max-w-xl bg-white rounded-2xl border border-[#E4E7EC] shadow-2xl overflow-hidden"
          >
            <div className="flex items-center gap-3 px-4 py-3.5 border-b border-[#E4E7EC]">
              <Search className="w-4 h-4 text-[#64748B] shrink-0" />
              <input
                type="text"
                autoFocus
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="اكتب اسم الأداة البرمجية للانتقال الفوري..."
                className="flex-1 text-sm text-[#0F172A] placeholder:text-[#94A3B8] focus:outline-none"
              />
              <button
                type="button"
                onClick={onClose}
                aria-label="إغلاق"
                className="p-1.5 rounded-lg text-[#64748B] hover:text-[#0F172A] hover:bg-[#F1F5F9]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="max-h-96 overflow-y-auto divide-y divide-[#F1F5F9]">
              {onOpenInvoices &&
                (!query.trim() ||
                  'استوديو الفواتير الضريبية عروض الأسعار محاسبة invoice zatca qr'.includes(
                    query.trim().toLowerCase()
                  )) && (
                  <button
                    type="button"
                    onClick={() => {
                      onOpenInvoices();
                      setQuery('');
                      onClose();
                    }}
                    className="w-full text-right px-4 py-3.5 bg-[#EFF6FF]/60 hover:bg-[#EFF6FF] transition-colors flex items-center justify-between gap-4 group"
                  >
                    <div className="flex items-center gap-3.5 min-w-0">
                      <div className="w-10 h-10 rounded-xl bg-[#2563EB] text-white flex items-center justify-center shrink-0">
                        <FileText className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <div className="text-sm font-bold text-[#0F172A] truncate">
                          استوديو الفواتير الضريبية وعروض الأسعار
                        </div>
                        <div className="text-xs text-[#1D4ED8] truncate mt-0.5">
                          المنتج التجاري المتكامل · ZATCA TLV QR · طباعة A4
                        </div>
                      </div>
                    </div>
                    <ArrowLeft className="w-4 h-4 text-[#2563EB] shrink-0" />
                  </button>
                )}

              {filtered.length > 0 ? (
                filtered.map((tool) => (
                  <button
                    key={tool.id}
                    type="button"
                    onClick={() => handleSelect(tool.id)}
                    className="w-full text-right px-4 py-3.5 hover:bg-[#F8FAFC] transition-colors flex items-center justify-between gap-4 group"
                  >
                    <div className="flex items-center gap-3.5 min-w-0">
                      <div className="w-10 h-10 rounded-xl bg-[#F1F5F9] group-hover:bg-[#EFF6FF] text-[#0F172A] group-hover:text-[#2563EB] flex items-center justify-center shrink-0 transition-colors">
                        <ToolIcon toolId={tool.id} className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <div className="text-sm font-semibold text-[#0F172A] truncate">
                          {tool.name}
                        </div>
                        <div className="text-xs text-[#64748B] truncate mt-0.5">
                          {tool.categoryLabel} · {tool.englishName}
                        </div>
                      </div>
                    </div>

                    <ArrowLeft className="w-4 h-4 text-[#94A3B8] group-hover:text-[#2563EB] shrink-0 transition-colors" />
                  </button>
                ))
              ) : (
                <div className="p-8 text-center text-sm text-[#64748B]">
                  لا توجد أداة مطابقة لبحثك
                </div>
              )}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
