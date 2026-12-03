import { useState } from 'react';
import { ArrowLeft, Bookmark, Check, Copy, Trash2 } from 'lucide-react';
import { SavedResult, SoftwareTool, ToolId } from '../types/tools';
import { ToolIcon } from '../components/ToolIcon';

interface HistoryPageProps {
  tools: SoftwareTool[];
  favoriteIds: ToolId[];
  onToggleFavorite: (id: ToolId) => void;
  savedResults: SavedResult[];
  onDeleteResult: (id: string) => void;
  onClearResults: () => void;
  onLaunchTool: (id: ToolId) => void;
  onBrowseDirectory: () => void;
}

export function HistoryPage({
  tools,
  favoriteIds,
  onToggleFavorite,
  savedResults,
  onDeleteResult,
  onClearResults,
  onLaunchTool,
  onBrowseDirectory,
}: HistoryPageProps) {
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const favoriteTools = tools.filter((t) => favoriteIds.includes(t.id));

  const handleCopy = async (id: string, content: string) => {
    await navigator.clipboard?.writeText(content);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1600);
  };

  return (
    <div className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-12">
      <div>
        <p className="text-xs font-semibold text-[#2563EB] mb-1.5">
          التخزين المحلي السريع
        </p>
        <h1 className="font-display text-3xl font-bold text-[#0F172A]">
          السجل والأدوات المفضلة
        </h1>
        <p className="text-sm text-[#475569] mt-2">
          تُحفظ جميع المخرجات والأدوات المفضلة محلياً في متصفحك لسهولة الرجوع إليها ونسخها في أي وقت.
        </p>
      </div>

      {/* Favorite Tools Section */}
      <section className="space-y-4">
        <h2 className="font-display text-xl font-bold text-[#0F172A]">
          الأدوات المثبتة في المفضلة ({favoriteTools.length})
        </h2>

        {favoriteTools.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {favoriteTools.map((tool) => (
              <div
                key={tool.id}
                className="bg-white border border-[#E4E7EC] rounded-2xl p-5 flex items-center justify-between gap-4"
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <div className="w-10 h-10 rounded-xl bg-[#EFF6FF] text-[#2563EB] flex items-center justify-center shrink-0">
                    <ToolIcon toolId={tool.id} className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <div className="font-display text-sm font-bold text-[#0F172A] truncate">
                      {tool.name}
                    </div>
                    <div className="text-xs text-[#64748B] truncate">{tool.categoryLabel}</div>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => onToggleFavorite(tool.id)}
                    aria-label="إزالة من المفضلة"
                    className="p-2 rounded-lg text-[#2563EB] hover:bg-[#F1F5F9]"
                  >
                    <Bookmark className="w-4 h-4 fill-[#2563EB]" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onLaunchTool(tool.id)}
                    className="px-3 py-1.5 rounded-lg bg-[#0F172A] hover:bg-[#2563EB] text-white text-xs font-semibold transition-colors"
                  >
                    فتح
                  </button>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="bg-white border border-[#E4E7EC] rounded-2xl p-8 text-center">
            <p className="text-sm text-[#475569]">
              لم تقم بإضافة أي أداة إلى المفضلة بعد.
            </p>
            <button
              type="button"
              onClick={onBrowseDirectory}
              className="mt-4 inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#0F172A] hover:bg-[#2563EB] text-white text-xs font-semibold transition-colors"
            >
              <span>استكشف مكتبة الأدوات</span>
              <ArrowLeft className="w-3.5 h-3.5" />
            </button>
          </div>
        )}
      </section>

      {/* Saved Outputs History */}
      <section className="space-y-4">
        <div className="flex items-center justify-between gap-4">
          <h2 className="font-display text-xl font-bold text-[#0F172A]">
            سجل المخرجات المحفوظة ({savedResults.length})
          </h2>

          {savedResults.length > 0 && (
            <button
              type="button"
              onClick={onClearResults}
              className="text-xs font-semibold text-[#DC2626] hover:underline"
            >
              مسح السجل بالكامل
            </button>
          )}
        </div>

        {savedResults.length > 0 ? (
          <div className="grid grid-cols-1 gap-4">
            {savedResults.map((item) => (
              <div
                key={item.id}
                className="bg-white border border-[#E4E7EC] rounded-2xl p-5 space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2 text-xs text-[#64748B]">
                    <span className="font-semibold text-[#0F172A] text-sm">
                      {item.title}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{item.toolName}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono ltr-num">{item.createdAt}</span>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onLaunchTool(item.toolId)}
                      className="px-3 py-1.5 rounded-lg border border-[#E4E7EC] text-xs font-medium text-[#334155] hover:bg-[#F8FAFC]"
                    >
                      فتح الأداة
                    </button>
                    <button
                      type="button"
                      onClick={() => handleCopy(item.id, item.content)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#0F172A] hover:bg-[#2563EB] text-white text-xs font-semibold transition-colors"
                    >
                      {copiedId === item.id ? (
                        <Check className="w-3.5 h-3.5" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                      <span>{copiedId === item.id ? 'تم النسخ' : 'نسخ'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteResult(item.id)}
                      aria-label="حذف السجل"
                      className="p-1.5 rounded-lg text-[#64748B] hover:text-[#DC2626] hover:bg-[#FEF2F2]"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <pre
                  dir="auto"
                  className="p-3.5 rounded-xl bg-[#0B0F19] text-[#E2E8F0] font-mono text-xs leading-relaxed overflow-x-auto max-h-40"
                >
                  {item.content}
                </pre>
              </div>
            ))}
          </div>
        ) : (
          <div className="bg-white border border-[#E4E7EC] rounded-2xl p-10 text-center">
            <p className="font-display text-base font-bold text-[#0F172A]">
              لا توجد مخرجات محفوظة حتى الآن
            </p>
            <p className="text-sm text-[#64748B] mt-1.5">
              عند استخدام أي أداة داخل مساحة العمل اضغط على &ldquo;حفظ في السجل&rdquo; للاحتفاظ بالنتيجة هنا.
            </p>
            <button
              type="button"
              onClick={() => onLaunchTool('json-formatter')}
              className="mt-5 inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-xs font-semibold transition-colors"
            >
              <span>افتح مساحة العمل</span>
              <ArrowLeft className="w-3.5 h-3.5" />
            </button>
          </div>
        )}
      </section>
    </div>
  );
}
