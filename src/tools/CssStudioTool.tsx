import { useState } from 'react';
import { BookmarkPlus, Check, Copy } from 'lucide-react';

interface ToolProps {
  onSaveResult: (title: string, content: string) => void;
}

export function CssStudioTool({ onSaveResult }: ToolProps) {
  const [mode, setMode] = useState<'gradient' | 'grid'>('gradient');

  // Gradient & Shadow
  const [gradType, setGradType] = useState<'linear' | 'radial'>('linear');
  const [colorA, setColorA] = useState('#2563EB');
  const [colorB, setColorB] = useState('#0EA5E9');
  const [angle, setAngle] = useState(135);
  const [shadowY, setShadowY] = useState(18);
  const [shadowBlur, setShadowBlur] = useState(36);
  const [shadowAlpha, setShadowAlpha] = useState(16);

  // CSS Grid Builder
  const [cols, setCols] = useState(3);
  const [rows, setRows] = useState(2);
  const [gapPx, setGapPx] = useState(16);

  const [copied, setCopied] = useState(false);

  const gradientCss =
    gradType === 'linear'
      ? `linear-gradient(${angle}deg, ${colorA}, ${colorB})`
      : `radial-gradient(circle at center, ${colorA}, ${colorB})`;
  const shadowCss = `0px ${shadowY}px ${shadowBlur}px -8px rgba(15, 23, 42, ${(
    shadowAlpha / 100
  ).toFixed(2)})`;

  const gridCss = `.grid-container {\n  display: grid;\n  grid-template-columns: repeat(${cols}, minmax(0, 1fr));\n  grid-template-rows: repeat(${rows}, minmax(0, 1fr));\n  gap: ${gapPx}px;\n}\n/* Tailwind: grid grid-cols-${cols} gap-[${gapPx}px] */`;

  const activeCode =
    mode === 'gradient'
      ? `background: ${gradientCss};\nbox-shadow: ${shadowCss};`
      : gridCss;

  const handleCopy = async () => {
    await navigator.clipboard?.writeText(activeCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 1600);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-1.5 p-1 rounded-xl bg-[#F1F5F9] w-fit">
        <button
          type="button"
          onClick={() => setMode('gradient')}
          className={`px-3.5 py-2 rounded-lg text-xs font-medium transition-colors ${
            mode === 'gradient'
              ? 'bg-white text-[#0F172A] shadow-sm font-semibold'
              : 'text-[#475569]'
          }`}
        >
          التدرجات والظلال
        </button>
        <button
          type="button"
          onClick={() => setMode('grid')}
          className={`px-3.5 py-2 rounded-lg text-xs font-medium transition-colors ${
            mode === 'grid'
              ? 'bg-white text-[#0F172A] shadow-sm font-semibold'
              : 'text-[#475569]'
          }`}
        >
          مولد شبكات CSS Grid
        </button>
      </div>

      {mode === 'gradient' ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-6 space-y-5">
            <div className="grid grid-cols-3 gap-3">
              <div className="p-3 rounded-xl border border-[#E4E7EC] bg-[#F8FAFC]">
                <label className="block text-[11px] text-[#475569] mb-1.5">النوع</label>
                <select
                  value={gradType}
                  onChange={(e) => setGradType(e.target.value as 'linear' | 'radial')}
                  className="w-full h-9 px-2 rounded-lg border border-[#CBD5E1] bg-white text-xs"
                >
                  <option value="linear">خطي Linear</option>
                  <option value="radial">دائري Radial</option>
                </select>
              </div>
              <div className="p-3 rounded-xl border border-[#E4E7EC] bg-[#F8FAFC]">
                <label className="block text-[11px] text-[#475569] mb-1.5">اللون 1</label>
                <div className="flex items-center gap-2">
                  <input
                    type="color"
                    value={colorA}
                    onChange={(e) => setColorA(e.target.value)}
                    className="w-8 h-8 rounded border border-[#CBD5E1] cursor-pointer"
                  />
                  <span className="font-mono text-[11px] uppercase ltr-num">{colorA}</span>
                </div>
              </div>
              <div className="p-3 rounded-xl border border-[#E4E7EC] bg-[#F8FAFC]">
                <label className="block text-[11px] text-[#475569] mb-1.5">اللون 2</label>
                <div className="flex items-center gap-2">
                  <input
                    type="color"
                    value={colorB}
                    onChange={(e) => setColorB(e.target.value)}
                    className="w-8 h-8 rounded border border-[#CBD5E1] cursor-pointer"
                  />
                  <span className="font-mono text-[11px] uppercase ltr-num">{colorB}</span>
                </div>
              </div>
            </div>

            <div className="space-y-4 p-5 rounded-xl border border-[#E4E7EC] bg-white">
              {gradType === 'linear' && (
                <div>
                  <div className="flex justify-between text-xs mb-1.5">
                    <span>زاوية التدرج</span>
                    <span className="font-mono tabular-nums ltr-num">{angle}°</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={360}
                    value={angle}
                    onChange={(e) => setAngle(Number(e.target.value))}
                    className="w-full accent-[#2563EB]"
                  />
                </div>
              )}

              <div>
                <div className="flex justify-between text-xs mb-1.5">
                  <span>إزاحة الظل (Y)</span>
                  <span className="font-mono tabular-nums ltr-num">{shadowY} px</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={48}
                  value={shadowY}
                  onChange={(e) => setShadowY(Number(e.target.value))}
                  className="w-full accent-[#2563EB]"
                />
              </div>

              <div>
                <div className="flex justify-between text-xs mb-1.5">
                  <span>تشتيت الظل (Blur)</span>
                  <span className="font-mono tabular-nums ltr-num">{shadowBlur} px</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={80}
                  value={shadowBlur}
                  onChange={(e) => setShadowBlur(Number(e.target.value))}
                  className="w-full accent-[#2563EB]"
                />
              </div>

              <div>
                <div className="flex justify-between text-xs mb-1.5">
                  <span>كثافة الظل</span>
                  <span className="font-mono tabular-nums ltr-num">{shadowAlpha}%</span>
                </div>
                <input
                  type="range"
                  min={4}
                  max={50}
                  value={shadowAlpha}
                  onChange={(e) => setShadowAlpha(Number(e.target.value))}
                  className="w-full accent-[#2563EB]"
                />
              </div>
            </div>
          </div>

          <div className="lg:col-span-6 space-y-4">
            <div className="h-60 rounded-2xl border border-[#E4E7EC] bg-[#F8FAFC] studio-grid-bg flex items-center justify-center p-8">
              <div
                style={{ background: gradientCss, boxShadow: shadowCss }}
                className="w-full max-w-xs h-32 rounded-2xl flex items-center justify-center text-white font-display font-bold text-base"
              >
                معاينة الطبقة المباشرة
              </div>
            </div>
            <pre dir="ltr" className="p-4 rounded-xl bg-[#0B0F19] text-[#E2E8F0] font-mono text-xs overflow-x-auto">
              {activeCode}
            </pre>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-5 p-5 rounded-xl border border-[#E4E7EC] bg-[#F8FAFC] space-y-5">
            <div>
              <div className="flex justify-between text-xs font-medium mb-1.5">
                <span>عدد الأعمدة (Columns)</span>
                <span className="font-mono ltr-num">{cols}</span>
              </div>
              <input
                type="range"
                min={1}
                max={6}
                value={cols}
                onChange={(e) => setCols(Number(e.target.value))}
                className="w-full accent-[#2563EB]"
              />
            </div>
            <div>
              <div className="flex justify-between text-xs font-medium mb-1.5">
                <span>عدد الصفوف (Rows)</span>
                <span className="font-mono ltr-num">{rows}</span>
              </div>
              <input
                type="range"
                min={1}
                max={4}
                value={rows}
                onChange={(e) => setRows(Number(e.target.value))}
                className="w-full accent-[#2563EB]"
              />
            </div>
            <div>
              <div className="flex justify-between text-xs font-medium mb-1.5">
                <span>المسافة الفاصلة (Gap)</span>
                <span className="font-mono ltr-num">{gapPx} px</span>
              </div>
              <input
                type="range"
                min={4}
                max={32}
                step={2}
                value={gapPx}
                onChange={(e) => setGapPx(Number(e.target.value))}
                className="w-full accent-[#2563EB]"
              />
            </div>
          </div>

          <div className="lg:col-span-7 space-y-4">
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))`,
                gridTemplateRows: `repeat(${rows}, minmax(0, 1fr))`,
                gap: `${gapPx}px`,
              }}
              className="p-5 rounded-2xl border border-[#E4E7EC] bg-[#F8FAFC] min-h-[220px]"
            >
              {Array.from({ length: cols * rows }).map((_, i) => (
                <div
                  key={i}
                  className="rounded-xl bg-[#2563EB]/10 border border-[#2563EB]/30 flex items-center justify-center font-mono text-xs font-semibold text-[#1D4ED8] min-h-[56px]"
                >
                  {i + 1}
                </div>
              ))}
            </div>
            <pre dir="ltr" className="p-4 rounded-xl bg-[#0B0F19] text-[#E2E8F0] font-mono text-xs overflow-x-auto">
              {activeCode}
            </pre>
          </div>
        </div>
      )}

      <div className="flex items-center justify-end gap-2.5">
        <button
          type="button"
          onClick={() => onSaveResult(`CSS (${mode})`, activeCode)}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-[#CBD5E1] bg-white hover:bg-[#F8FAFC] text-xs font-semibold text-[#0F172A]"
        >
          <BookmarkPlus className="w-4 h-4" />
          <span>حفظ في السجل</span>
        </button>
        <button
          type="button"
          onClick={handleCopy}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] text-xs font-semibold text-white"
        >
          {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
          <span>{copied ? 'تم النسخ' : 'نسخ كود CSS'}</span>
        </button>
      </div>
    </div>
  );
}
