import { useMemo, useState } from 'react';
import { RotateCcw, Search, UploadCloud } from 'lucide-react';
import { motion } from 'motion/react';
import { TOOL_CATEGORIES } from '../data/tools';
import { SoftwareTool, ToolCategoryId, ToolId } from '../types/tools';
import { ToolPreviewCard } from '../components/ToolPreviewCard';

interface DirectoryPageProps {
  tools: SoftwareTool[];
  selectedCategory: ToolCategoryId;
  onCategoryChange: (cat: ToolCategoryId) => void;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  favoriteIds: ToolId[];
  onToggleFavorite: (id: ToolId) => void;
  onLaunchTool: (id: ToolId) => void;
  onNavigateUpload: () => void;
}

export function DirectoryPage({
  tools,
  selectedCategory,
  onCategoryChange,
  searchQuery,
  onSearchChange,
  favoriteIds,
  onToggleFavorite,
  onLaunchTool,
  onNavigateUpload,
}: DirectoryPageProps) {
  const [onlyFavorites, setOnlyFavorites] = useState(false);

  const filteredTools = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return tools.filter((t) => {
      if (selectedCategory !== 'all' && t.category !== selectedCategory) return false;
      if (onlyFavorites && !favoriteIds.includes(t.id)) return false;
      if (q) {
        const text = `${t.name} ${t.englishName} ${t.tagline} ${t.description} ${t.categoryLabel}`.toLowerCase();
        if (!text.includes(q)) return false;
      }
      return true;
    });
  }, [tools, selectedCategory, onlyFavorites, favoriteIds, searchQuery]);

  const resetAll = () => {
    onCategoryChange('all');
    onSearchChange('');
    setOnlyFavorites(false);
  };

  return (
    <div className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <div className="mb-8 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold text-[#2563EB] mb-1.5">الدليل الشامل</p>
          <h1 className="font-display text-3xl font-bold text-[#0F172A]">
            مكتبة الأدوات الإلكترونية البرمجية
          </h1>
        </div>

        <div className="flex items-center gap-4">
          <span className="text-sm text-[#64748B] tabular-nums">
            عرض {filteredTools.length} من {tools.length} أداة
          </span>
          <button
            type="button"
            onClick={onNavigateUpload}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-xs font-semibold transition-colors whitespace-nowrap"
          >
            <UploadCloud className="w-4 h-4" />
            <span>رفع أداة جديدة</span>
          </button>
        </div>
      </div>

      {/* Filter Toolbar */}
      <div className="bg-white border border-[#E4E7EC] rounded-2xl p-4 sm:p-5 mb-8 space-y-4">
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          {TOOL_CATEGORIES.map((cat) => {
            const active = selectedCategory === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => onCategoryChange(cat.id)}
                className={`relative px-4 py-2 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'text-white'
                    : 'text-[#475569] bg-[#F8FAFC] hover:bg-[#F1F5F9] hover:text-[#0F172A]'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="directory-cat-pill"
                    transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
                    className="absolute inset-0 bg-[#0F172A] rounded-lg"
                  />
                )}
                <span className="relative z-10">{cat.label}</span>
              </button>
            );
          })}
        </div>

        <div className="pt-4 border-t border-[#F1F5F9] flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-[#64748B] absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="ابحث باسم الأداة أو الوظيفة البرمجية..."
              className="w-full h-10 pr-10 pl-4 rounded-xl border border-[#CBD5E1] bg-[#F8FAFC] focus:bg-white text-sm focus:outline-none focus:border-[#2563EB]"
            />
          </div>

          <label className="inline-flex items-center gap-2 text-sm text-[#334155] cursor-pointer select-none">
            <input
              type="checkbox"
              checked={onlyFavorites}
              onChange={(e) => setOnlyFavorites(e.target.checked)}
              className="w-4 h-4 accent-[#2563EB]"
            />
            <span>المفضلة فقط ({favoriteIds.length})</span>
          </label>
        </div>
      </div>

      {/* Rich Tool Cards Grid */}
      {filteredTools.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredTools.map((tool, index) => (
            <motion.div
              key={tool.id}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{
                duration: 0.24,
                delay: Math.min(index * 0.03, 0.2),
                ease: [0.16, 1, 0.3, 1],
              }}
            >
              <ToolPreviewCard
                tool={tool}
                isFavorite={favoriteIds.includes(tool.id)}
                onToggleFavorite={onToggleFavorite}
                onLaunch={onLaunchTool}
              />
            </motion.div>
          ))}
        </div>
      ) : (
        <div className="bg-white border border-[#E4E7EC] rounded-2xl p-12 text-center">
          <p className="font-display text-lg font-bold text-[#0F172A]">
            لا توجد أدوات مطابقة في هذا التصنيف
          </p>
          <p className="text-sm text-[#64748B] mt-2">
            {selectedCategory === 'custom'
              ? 'يمكنك رفع أداتك البرمجية الخاصة الآن لتظهر هنا.'
              : 'يمكنك إعادة ضبط الفلاتر لعرض جميع الأدوات المتاحة.'}
          </p>
          <div className="mt-6 flex items-center justify-center gap-3">
            <button
              type="button"
              onClick={resetAll}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#0F172A] hover:bg-[#2563EB] text-white text-sm font-medium transition-colors"
            >
              <RotateCcw className="w-4 h-4" />
              <span>عرض الكل</span>
            </button>
            <button
              type="button"
              onClick={onNavigateUpload}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl border border-[#CBD5E1] bg-white text-[#0F172A] text-sm font-medium"
            >
              <UploadCloud className="w-4 h-4" />
              <span>رفع أداة جديدة</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
