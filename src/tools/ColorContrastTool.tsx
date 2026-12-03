import { useMemo, useState } from 'react';
import { ArrowLeftRight, BookmarkPlus, Check, Copy } from 'lucide-react';

interface ToolProps {
  onSaveResult: (title: string, content: string) => void;
}

function hexToRgb(hex: string): { r: number; g: number; b: number } | null {
  const clean = hex.replace('#', '').trim();
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean;
  if (!/^[0-9a-fA-F]{6}$/.test(full)) return null;
  return {
    r: parseInt(full.slice(0, 2), 16),
    g: parseInt(full.slice(2, 4), 16),
    b: parseInt(full.slice(4, 6), 16),
  };
}

function rgbToHex(r: number, g: number, b: number): string {
  const clamp = (n: number) => Math.max(0, Math.min(255, Math.round(n)));
  return (
    '#' +
    [clamp(r), clamp(g), clamp(b)]
      .map((n) => n.toString(16).padStart(2, '0'))
      .join('')
      .toUpperCase()
  );
}

function mixColors(
  c1: { r: number; g: number; b: number },
  c2: { r: number; g: number; b: number },
  weight: number
) {
  return rgbToHex(
    c1.r * (1 - weight) + c2.r * weight,
    c1.g * (1 - weight) + c2.g * weight,
    c1.b * (1 - weight) + c2.b * weight
  );
}

function rgbToHsl(r: number, g: number, b: number): string {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  let h = 0;
  let s = 0;
  const l = (max + min) / 2;
  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case rn:
        h = (gn - bn) / d + (gn < bn ? 6 : 0);
        break;
      case gn:
        h = (bn - rn) / d + 2;
        break;
      case bn:
        h = (rn - gn) / d + 4;
        break;
    }
    h /= 6;
  }
  return `hsl(${Math.round(h * 360)}, ${Math.round(s * 100)}%, ${Math.round(l * 100)}%)`;
}

function relativeLuminance(r: number, g: number, b: number): number {
  const [rs, gs, bs] = [r, g, b].map((c) => {
    const v = c / 255;
    return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * rs + 0.7152 * gs + 0.0722 * bs;
}

const PRESETS = [
  { name: 'كوبالت احترافي', fg: '#FFFFFF', bg: '#2563EB' },
  { name: 'حبر داكن', fg: '#0F172A', bg: '#F8FAFC' },
  { name: 'وضع ليلي نقي', fg: '#E2E8F0', bg: '#0B0F19' },
  { name: 'زمردي متزن', fg: '#064E3B', bg: '#ECFDF5' },
];

export function ColorContrastTool({ onSaveResult }: ToolProps) {
  const [fg, setFg] = useState('#FFFFFF');
  const [bg, setBg] = useState('#2563EB');
  const [copiedScale, setCopiedScale] = useState(false);
  const [copiedSwatch, setCopiedSwatch] = useState<string | null>(null);

  const fgRgb = hexToRgb(fg) ?? { r: 255, g: 255, b: 255 };
  const bgRgb = hexToRgb(bg) ?? { r: 37, g: 99, b: 235 };

  const l1 = relativeLuminance(fgRgb.r, fgRgb.g, fgRgb.b);
  const l2 = relativeLuminance(bgRgb.r, bgRgb.g, bgRgb.b);
  const ratio = (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);

  const passAA = ratio >= 4.5;
  const passAAA = ratio >= 7.0;
  const passLargeAA = ratio >= 3.0;

  // Generate 10-step algorithmic shade scale (50 -> 950) from background/brand color
  const shadeScale = useMemo(() => {
    const white = { r: 255, g: 255, b: 255 };
    const dark = { r: 9, g: 14, b: 26 };
    return [
      { step: 50, hex: mixColors(bgRgb, white, 0.92) },
      { step: 100, hex: mixColors(bgRgb, white, 0.82) },
      { step: 200, hex: mixColors(bgRgb, white, 0.65) },
      { step: 300, hex: mixColors(bgRgb, white, 0.45) },
      { step: 400, hex: mixColors(bgRgb, white, 0.22) },
      { step: 500, hex: rgbToHex(bgRgb.r, bgRgb.g, bgRgb.b) },
      { step: 600, hex: mixColors(bgRgb, dark, 0.16) },
      { step: 700, hex: mixColors(bgRgb, dark, 0.34) },
      { step: 800, hex: mixColors(bgRgb, dark, 0.52) },
      { step: 900, hex: mixColors(bgRgb, dark, 0.7) },
      { step: 950, hex: mixColors(bgRgb, dark, 0.84) },
    ];
  }, [bgRgb]);

  const cssVariablesCode = `:root {\n${shadeScale
    .map((s) => `  --brand-${s.step}: ${s.hex};`)
    .join('\n')}\n}`;

  const copySwatch = async (hex: string) => {
    await navigator.clipboard?.writeText(hex);
    setCopiedSwatch(hex);
    setTimeout(() => setCopiedSwatch(null), 1300);
  };

  const copyScale = async () => {
    await navigator.clipboard?.writeText(cssVariablesCode);
    setCopiedScale(true);
    setTimeout(() => setCopiedScale(false), 1600);
  };

  return (
    <div className="space-y-8">
      {/* Contrast Lab */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-6 space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="p-4 rounded-xl border border-[#E4E7EC] bg-[#F8FAFC] space-y-3">
              <label className="block text-xs font-semibold text-[#0F172A]">
                لون النص (Foreground)
              </label>
              <div className="flex items-center gap-3">
                <input
                  type="color"
                  value={hexToRgb(fg) ? fg : '#FFFFFF'}
                  onChange={(e) => setFg(e.target.value.toUpperCase())}
                  className="w-11 h-11 rounded-lg border border-[#CBD5E1] cursor-pointer bg-white p-0.5"
                />
                <input
                  type="text"
                  value={fg}
                  onChange={(e) => setFg(e.target.value)}
                  dir="ltr"
                  className="flex-1 h-10 px-3 rounded-lg border border-[#CBD5E1] bg-white font-mono text-sm uppercase"
                />
              </div>
              <div className="font-mono text-[11px] text-[#64748B] ltr-num">
                rgb({fgRgb.r}, {fgRgb.g}, {fgRgb.b}) · {rgbToHsl(fgRgb.r, fgRgb.g, fgRgb.b)}
              </div>
            </div>

            <div className="p-4 rounded-xl border border-[#E4E7EC] bg-[#F8FAFC] space-y-3">
              <label className="block text-xs font-semibold text-[#0F172A]">
                اللون الأساسي / الخلفية (Brand / BG)
              </label>
              <div className="flex items-center gap-3">
                <input
                  type="color"
                  value={hexToRgb(bg) ? bg : '#2563EB'}
                  onChange={(e) => setBg(e.target.value.toUpperCase())}
                  className="w-11 h-11 rounded-lg border border-[#CBD5E1] cursor-pointer bg-white p-0.5"
                />
                <input
                  type="text"
                  value={bg}
                  onChange={(e) => setBg(e.target.value)}
                  dir="ltr"
                  className="flex-1 h-10 px-3 rounded-lg border border-[#CBD5E1] bg-white font-mono text-sm uppercase"
                />
              </div>
              <div className="font-mono text-[11px] text-[#64748B] ltr-num">
                rgb({bgRgb.r}, {bgRgb.g}, {bgRgb.b}) · {rgbToHsl(bgRgb.r, bgRgb.g, bgRgb.b)}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => {
                setFg(bg);
                setBg(fg);
              }}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-[#CBD5E1] bg-white hover:bg-[#F8FAFC] text-xs font-semibold text-[#0F172A]"
            >
              <ArrowLeftRight className="w-3.5 h-3.5" />
              <span>تبديل اللونين</span>
            </button>

            <div className="flex flex-wrap items-center gap-2">
              {PRESETS.map((p) => (
                <button
                  key={p.name}
                  type="button"
                  onClick={() => {
                    setFg(p.fg);
                    setBg(p.bg);
                  }}
                  className="px-3 py-1.5 rounded-lg border border-[#E2E8F0] bg-white hover:border-[#94A3B8] text-xs text-[#334155]"
                >
                  {p.name}
                </button>
              ))}
            </div>
          </div>

          {/* Contrast Matrix */}
          <div className="p-5 rounded-xl border border-[#E4E7EC] bg-white space-y-4">
            <div className="flex items-baseline justify-between">
              <span className="text-sm font-medium text-[#475569]">نسبة التباين المحسوبة</span>
              <span className="font-mono tabular-nums text-3xl font-bold text-[#0F172A] ltr-num">
                {ratio.toFixed(2)}:1
              </span>
            </div>

            <div className="grid grid-cols-3 gap-3 pt-3 border-t border-[#F1F5F9] text-xs">
              <div>
                <div className="text-[#64748B]">نص عادي AA</div>
                <div className={`font-semibold mt-1 ${passAA ? 'text-[#16A34A]' : 'text-[#DC2626]'}`}>
                  {passAA ? 'ناجح (≥ 4.5)' : 'غير مطابق'}
                </div>
              </div>
              <div>
                <div className="text-[#64748B]">نص عادي AAA</div>
                <div className={`font-semibold mt-1 ${passAAA ? 'text-[#16A34A]' : 'text-[#D97706]'}`}>
                  {passAAA ? 'ناجح (≥ 7.0)' : 'جزئي'}
                </div>
              </div>
              <div>
                <div className="text-[#64748B]">عناوين / أزرار</div>
                <div
                  className={`font-semibold mt-1 ${
                    passLargeAA ? 'text-[#16A34A]' : 'text-[#DC2626]'
                  }`}
                >
                  {passLargeAA ? 'ناجح (≥ 3.0)' : 'غير مطابق'}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Live UI Preview Card */}
        <div className="lg:col-span-6 flex flex-col justify-between gap-4">
          <div
            style={{ backgroundColor: bg, color: fg }}
            className="flex-1 rounded-2xl border border-[#E4E7EC] p-8 flex flex-col justify-between min-h-[270px] transition-colors duration-150"
          >
            <div>
              <div className="text-xs opacity-80">معاينة تباين الواجهة الحية</div>
              <h3 className="font-display text-2xl font-bold mt-2">
                وضوح القراءة وتوازن الألوان في التطبيقات
              </h3>
              <p className="text-sm leading-relaxed mt-3 opacity-90">
                هذه الفقرة توضح قراءة النصوص العادية فوق لون الخلفية المختار لضمان مطابقة إرشادات الوصول الرقمي.
              </p>
            </div>

            <div className="pt-6 flex flex-wrap items-center justify-between gap-4">
              <span
                style={{ borderColor: fg }}
                className="px-4 py-2 rounded-lg border text-xs font-semibold"
              >
                معاينة زر تفاعلي
              </span>
              <span className="text-xs font-mono ltr-num">
                {fg.toUpperCase()} on {bg.toUpperCase()}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Automatic 11-Step Color Scale Generator (50 -> 950) */}
      <div className="pt-6 border-t border-[#E4E7EC] space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="font-display text-lg font-bold text-[#0F172A]">
              مولد التدرج اللوني التلقائي (50 – 950)
            </h3>
            <p className="text-xs text-[#64748B] mt-0.5">
              اضغط على أي درجة لنسخ كود HEX الخاص بها، أو انسخ متغيرات CSS بالكامل.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() =>
                onSaveResult(`تدرج لوني (${bg.toUpperCase()})`, cssVariablesCode)
              }
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#CBD5E1] bg-white hover:bg-[#F8FAFC] text-xs font-semibold text-[#0F172A]"
            >
              <BookmarkPlus className="w-4 h-4" />
              <span>حفظ السلم في السجل</span>
            </button>
            <button
              type="button"
              onClick={copyScale}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#0F172A] hover:bg-[#2563EB] text-white text-xs font-semibold transition-colors"
            >
              {copiedScale ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
              <span>{copiedScale ? 'تم نسخ المتغيرات' : 'نسخ CSS Variables'}</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-3 sm:grid-cols-6 lg:grid-cols-11 gap-2.5">
          {shadeScale.map((s) => (
            <button
              key={s.step}
              type="button"
              onClick={() => copySwatch(s.hex)}
              className="text-right group rounded-xl border border-[#E4E7EC] overflow-hidden bg-white hover:border-[#2563EB] transition-colors"
            >
              <div style={{ backgroundColor: s.hex }} className="h-14 w-full" />
              <div className="p-2">
                <div className="font-mono text-[11px] font-bold text-[#0F172A] ltr-num">
                  {s.step}
                </div>
                <div className="font-mono text-[10px] text-[#64748B] ltr-num">
                  {copiedSwatch === s.hex ? 'Copied!' : s.hex}
                </div>
              </div>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
