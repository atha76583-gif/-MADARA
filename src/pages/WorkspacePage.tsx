import { useMemo, useState } from 'react';
import { Bookmark, Search, UploadCloud } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { SoftwareTool, ToolId } from '../types/tools';
import { ToolIcon } from '../components/ToolIcon';
import { ToolWorkbench } from '../tools/ToolWorkbench';

interface WorkspacePageProps {
  tools: SoftwareTool[];
  activeToolId: ToolId;
  onSelectTool: (id: ToolId) => void;
  favoriteIds: ToolId[];
  onToggleFavorite: (id: ToolId) => void;
  onSaveResult: (toolId: ToolId, toolName: string, title: string, content: string) => void;
  onNavigateDirectory: () => void;
  onNavigateUpload: () => void;
}

export function WorkspacePage({
  tools,
  activeToolId,
  onSelectTool,
  favoriteIds,
  onToggleFavorite,
  onSaveResult,
  onNavigateDirectory,
  onNavigateUpload,
}: WorkspacePageProps) {
  const [sidebarQuery, setSidebarQuery] = useState('');

  const activeTool = tools.find((t) => t.id === activeToolId) ?? tools[0];
  const isFav = favoriteIds.includes(activeTool.id);

  const visibleTools = useMemo(() => {
    const q = sidebarQuery.trim().toLowerCase();
    if (!q) return tools;
    return tools.filter((t) =>
      `${t.name} ${t.englishName} ${t.categoryLabel} ${t.tagline}`.toLowerCase().includes(q)
    );
  }, [tools, sidebarQuery]);

  return (
    <div className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Sidebar Switcher */}
        <aside className="lg:col-span-3 bg-white border border-[#E2E8F0] rounded-2xl p-3 lg:sticky lg:top-20 space-y-2">
          <div className="px-2 pt-1 text-xs font-semibold text-[#64748B] flex items-center justify-between">
            <span className="tabular-nums">الأدوات المتاحة ({tools.length})</span>
            <button
              type="button"
              onClick={onNavigateUpload}
              className="inline-flex items-center gap-1 text-[#2563EB] hover:underline"
            >
              <UploadCloud className="w-3.5 h-3.5" />
              <span>رفع أداة</span>
            </button>
          </div>

          <div className="relative">
            <Search className="w-3.5 h-3.5 text-[#64748B] absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={sidebarQuery}
              onChange={(e) => setSidebarQuery(e.target.value)}
              placeholder="تصفية سريعة للأدوات..."
              className="w-full h-9 pr-8 pl-3 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] text-xs focus:outline-none focus:border-[#2563EB]"
            />
          </div>

          <div className="flex lg:flex-col gap-1 overflow-x-auto lg:overflow-y-auto lg:max-h-[calc(100vh-13rem)] pb-1 lg:pb-0">
            {visibleTools.map((tool) => {
              const active = tool.id === activeTool.id;
              return (
                <button
                  key={tool.id}
                  type="button"
                  onClick={() => onSelectTool(tool.id)}
                  className={`relative flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-right text-xs font-medium transition-colors whitespace-nowrap lg:whitespace-normal shrink-0 ${
                    active
                      ? 'bg-[#0A0F1D] text-white'
                      : 'text-[#334155] hover:bg-[#F1F5F9] hover:text-[#0F172A]'
                  }`}
                >
                  <ToolIcon
                    toolId={tool.id}
                    className={`w-4 h-4 shrink-0 ${
                      active ? 'text-[#60A5FA]' : 'text-[#64748B]'
                    }`}
                  />
                  <div className="min-w-0 flex-1">
                    <div className="truncate">{tool.name}</div>
                    <div
                      className={`text-[10px] truncate hidden lg:block ${
                        active ? 'text-[#94A3B8]' : 'text-[#64748B]'
                      }`}
                    >
                      {tool.categoryLabel}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </aside>

        {/* Main Interactive Tool Viewport */}
        <div className="lg:col-span-9 bg-white border border-[#E2E8F0] rounded-2xl p-6 sm:p-8 min-h-[620px]">
          <div className="flex flex-wrap items-start justify-between gap-4 pb-6 mb-6 border-b border-[#E2E8F0]">
            <div>
              <div className="flex items-center gap-2 text-xs text-[#64748B] mb-1.5">
                <button
                  type="button"
                  onClick={onNavigateDirectory}
                  className="hover:text-[#2563EB]"
                >
                  مكتبة الأدوات
                </button>
                <span aria-hidden="true">/</span>
                <span>{activeTool.categoryLabel}</span>
                <span aria-hidden="true">/</span>
                <span className="font-mono ltr-num">{activeTool.englishName}</span>
              </div>

              <h1 className="font-display text-2xl font-bold text-[#0F172A]">
                {activeTool.name}
              </h1>
              <p className="text-sm text-[#475569] mt-1 leading-relaxed">
                {activeTool.description}
              </p>
            </div>

            <button
              type="button"
              onClick={() => onToggleFavorite(activeTool.id)}
              className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                isFav
                  ? 'bg-[#EFF6FF] border-[#BFDBFE] text-[#2563EB]'
                  : 'bg-white border-[#CBD5E1] text-[#334155] hover:bg-[#F8FAFC]'
              }`}
            >
              <Bookmark className={`w-4 h-4 ${isFav ? 'fill-[#2563EB]' : ''}`} />
              <span>{isFav ? 'في المفضلة' : 'حفظ في المفضلة'}</span>
            </button>
          </div>

          <AnimatePresence mode="wait">
            <motion.div
              key={activeTool.id}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            >
              <ToolWorkbench
                tool={activeTool}
                onSaveResult={(title, content) =>
                  onSaveResult(activeTool.id, activeTool.name, title, content)
                }
              />
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}
