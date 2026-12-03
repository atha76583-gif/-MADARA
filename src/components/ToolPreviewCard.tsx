import { ArrowLeft, Bookmark, Check } from 'lucide-react';
import { SoftwareTool, ToolId } from '../types/tools';
import { ToolIcon } from './ToolIcon';

interface ToolPreviewCardProps {
  tool: SoftwareTool;
  isFavorite: boolean;
  onToggleFavorite: (id: ToolId) => void;
  onLaunch: (id: ToolId) => void;
}

function CardMiniStage({ tool }: { tool: SoftwareTool }) {
  if (tool.id === 'color-contrast') {
    return (
      <div className="h-28 rounded-xl border border-[#E2E8F0] overflow-hidden flex flex-col">
        <div className="flex-1 grid grid-cols-6">
          {['#DBEAFE', '#93C5FD', '#3B82F6', '#2563EB', '#1D4ED8', '#1E3A8A'].map((hex) => (
            <div key={hex} style={{ backgroundColor: hex }} />
          ))}
        </div>
        <div className="px-3 py-2 bg-[#0A0F1D] text-white flex items-center justify-between font-mono text-[11px] ltr-num">
          <span>#2563EB / #FFFFFF</span>
          <span className="text-[#86EFAC]">5.17:1 AA</span>
        </div>
      </div>
    );
  }

  if (tool.id === 'css-studio') {
    return (
      <div className="h-28 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] studio-grid-bg p-3 flex items-center justify-between gap-3">
        <div
          style={{
            background: 'linear-gradient(135deg, #2563EB, #0EA5E9)',
            boxShadow: '0 10px 20px -6px rgba(37, 99, 235, 0.45)',
          }}
          className="w-20 h-16 rounded-lg shrink-0"
        />
        <pre dir="ltr" className="font-mono text-[10px] text-[#334155] leading-relaxed overflow-hidden">
          {tool.previewSample}
        </pre>
      </div>
    );
  }

  if (tool.id === 'qr-generator') {
    return (
      <div className="h-28 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3 flex items-center gap-3">
        <svg viewBox="0 0 36 36" className="w-16 h-16 shrink-0 bg-white p-1.5 rounded-lg border border-[#E2E8F0]" aria-hidden="true">
          <rect x="2" y="2" width="10" height="10" fill="#0F172A" />
          <rect x="4" y="4" width="6" height="6" fill="#FFFFFF" />
          <rect x="5" y="5" width="4" height="4" fill="#0F172A" />
          <rect x="24" y="2" width="10" height="10" fill="#0F172A" />
          <rect x="26" y="4" width="6" height="6" fill="#FFFFFF" />
          <rect x="27" y="5" width="4" height="4" fill="#0F172A" />
          <rect x="2" y="24" width="10" height="10" fill="#0F172A" />
          <rect x="4" y="26" width="6" height="6" fill="#FFFFFF" />
          <rect x="5" y="27" width="4" height="4" fill="#0F172A" />
          <rect x="15" y="6" width="4" height="4" fill="#2563EB" />
          <rect x="16" y="14" width="6" height="6" fill="#0F172A" />
          <rect x="24" y="18" width="8" height="4" fill="#0F172A" />
          <rect x="15" y="24" width="5" height="8" fill="#2563EB" />
          <rect x="26" y="26" width="6" height="6" fill="#0F172A" />
        </svg>
        <div dir="ltr" className="font-mono text-[10px] text-[#334155] leading-relaxed overflow-hidden">
          {tool.previewSample}
          <div className="text-[#2563EB] mt-1">SVG · PNG 1024px</div>
        </div>
      </div>
    );
  }

  if (tool.category === 'cyber') {
    return (
      <div className="h-28 rounded-xl bg-[#0A0F1D] border border-[#1E293B] p-3.5 overflow-hidden flex flex-col justify-between">
        <pre dir="ltr" className="font-mono text-[11px] text-[#93C5FD] leading-relaxed overflow-hidden">
          {tool.previewSample}
        </pre>
        <div dir="ltr" className="font-mono text-[10px] text-[#94A3B8] truncate">
          {tool.runtimeNote}
        </div>
      </div>
    );
  }

  return (
    <div className="h-28 rounded-xl bg-[#0A0F1D] border border-[#1E293B] p-3.5 overflow-hidden flex flex-col justify-between">
      <pre dir="ltr" className="font-mono text-[11px] text-[#E2E8F0] leading-relaxed overflow-hidden">
        {tool.previewSample}
      </pre>
      <div dir="ltr" className="font-mono text-[10px] text-[#94A3B8] truncate">
        {tool.englishName}
      </div>
    </div>
  );
}

export function ToolPreviewCard({
  tool,
  isFavorite,
  onToggleFavorite,
  onLaunch,
}: ToolPreviewCardProps) {
  return (
    <article className="group bg-white border border-[#E2E8F0] rounded-2xl p-5 flex flex-col justify-between gap-5 transition-all duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] hover:-translate-y-1 hover:shadow-lg hover:border-[#CBD5E1]">
      <div className="space-y-4">
        {/* Card Header: Icon + Unboxed Metadata + Favorite */}
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-[#F1F5F9] group-hover:bg-[#2563EB] text-[#0F172A] group-hover:text-white flex items-center justify-center shrink-0 transition-colors duration-200">
              <ToolIcon toolId={tool.id} className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 text-xs text-[#64748B] truncate">
                <span>{tool.categoryLabel}</span>
                {tool.isCustom && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="text-[#2563EB] font-medium">مرفوعة</span>
                  </>
                )}
              </div>
              <div className="font-mono text-[11px] text-[#64748B] truncate ltr-num">
                {tool.englishName}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => onToggleFavorite(tool.id)}
            aria-label={isFavorite ? 'إزالة من المفضلة' : 'إضافة للمفضلة'}
            className={`p-2 rounded-lg border transition-colors shrink-0 ${
              isFavorite
                ? 'bg-[#EFF6FF] border-[#BFDBFE] text-[#2563EB]'
                : 'bg-white border-[#E2E8F0] text-[#64748B] hover:text-[#0F172A]'
            }`}
          >
            <Bookmark className={`w-4 h-4 ${isFavorite ? 'fill-[#2563EB]' : ''}`} />
          </button>
        </div>

        {/* Rich Miniature Live Preview Frame */}
        <CardMiniStage tool={tool} />

        {/* Title & Detailed Capabilities */}
        <div>
          <h3 className="font-display text-lg font-bold text-[#0F172A] group-hover:text-[#2563EB] transition-colors">
            {tool.name}
          </h3>
          <p className="text-xs sm:text-sm text-[#475569] leading-relaxed mt-1.5">
            {tool.tagline}
          </p>

          <ul className="mt-3.5 space-y-1.5">
            {tool.capabilities.slice(0, 3).map((cap) => (
              <li key={cap} className="flex items-start gap-2 text-xs text-[#334155]">
                <Check className="w-3.5 h-3.5 text-[#2563EB] shrink-0 mt-0.5" />
                <span>{cap}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* Footer Bar */}
      <div className="pt-3.5 border-t border-[#F1F5F9] flex items-center justify-between gap-3">
        <span className="text-[11px] text-[#64748B] truncate">{tool.runtimeNote}</span>
        <button
          type="button"
          onClick={() => onLaunch(tool.id)}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#0F172A] group-hover:bg-[#2563EB] text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
        >
          <span>فتح الأداة</span>
          <ArrowLeft className="w-3.5 h-3.5" />
        </button>
      </div>
    </article>
  );
}
