import { useMemo, useState } from 'react';
import { BookmarkPlus, Check, Copy } from 'lucide-react';

interface ToolProps {
  onSaveResult: (title: string, content: string) => void;
}

const REGEX_PRESETS = [
  { label: 'بريد إلكتروني', pattern: '([\\w.-]+)@([\\w.-]+\\.[a-zA-Z]{2,})' },
  { label: 'رقم جوال سعودي', pattern: '\\b(05\\d{8})\\b' },
  { label: 'عنوان IPv4', pattern: '\\b(?:\\d{1,3}\\.){3}\\d{1,3}\\b' },
  { label: 'أكواد HEX', pattern: '#([0-9A-Fa-f]{6})\\b' },
  { label: 'روابط URL', pattern: 'https?:\\/\\/[^\\s]+' },
  { label: 'تاريخ YYYY-MM-DD', pattern: '(\\d{4})-(\\d{2})-(\\d{2})' },
];

export function RegexTesterTool({ onSaveResult }: ToolProps) {
  const [pattern, setPattern] = useState('([\\w.-]+)@([\\w.-]+\\.[a-zA-Z]{2,})');
  const [flags, setFlags] = useState('gu');
  const [sampleText, setSampleText] = useState(
    'فريق الهندسة: security@madara.com و support@madara.com — رقم التواصل 0551234567 — تاريخ الإصدار 2026-12-02.'
  );
  const [replacePattern, setReplacePattern] = useState('[$1 @ $2]');
  const [showReplace, setShowReplace] = useState(false);
  const [copiedReplace, setCopiedReplace] = useState(false);

  const result = useMemo(() => {
    if (!pattern) {
      return {
        error: null,
        matches: [] as { match: string; index: number; groups: string[] }[],
        parts: [{ text: sampleText, hit: false }],
        replaced: sampleText,
      };
    }
    try {
      const safeFlags = flags.includes('g') ? flags : `${flags}g`;
      const re = new RegExp(pattern, safeFlags);
      const parts: { text: string; hit: boolean }[] = [];
      const matches: { match: string; index: number; groups: string[] }[] = [];
      let lastIndex = 0;

      for (const m of sampleText.matchAll(re)) {
        const idx = m.index ?? 0;
        if (m[0] === '') continue;
        if (idx > lastIndex) {
          parts.push({ text: sampleText.slice(lastIndex, idx), hit: false });
        }
        parts.push({ text: m[0], hit: true });
        matches.push({
          match: m[0],
          index: idx,
          groups: m.slice(1).map((g) => g ?? ''),
        });
        lastIndex = idx + m[0].length;
      }

      if (lastIndex < sampleText.length) {
        parts.push({ text: sampleText.slice(lastIndex), hit: false });
      }

      const replaced = sampleText.replace(re, replacePattern);
      return { error: null, matches, parts, replaced };
    } catch (e) {
      return {
        error: e instanceof Error ? e.message : 'تعبير نمطي غير صالح',
        matches: [],
        parts: [{ text: sampleText, hit: false }],
        replaced: sampleText,
      };
    }
  }, [pattern, flags, sampleText, replacePattern]);

  const toggleFlag = (f: string) => {
    setFlags((prev) => (prev.includes(f) ? prev.replace(f, '') : prev + f));
  };

  const copyReplaced = async () => {
    await navigator.clipboard?.writeText(result.replaced);
    setCopiedReplace(true);
    setTimeout(() => setCopiedReplace(false), 1600);
  };

  return (
    <div className="space-y-5">
      {/* Pattern & Flags */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-center">
        <div className="md:col-span-8 flex items-center border border-[#CBD5E1] rounded-xl bg-white px-3.5 h-11 focus-within:border-[#2563EB]">
          <span className="font-mono text-sm text-[#94A3B8] select-none">/</span>
          <input
            type="text"
            dir="ltr"
            value={pattern}
            onChange={(e) => setPattern(e.target.value)}
            placeholder="أدخل التعبير النمطي..."
            className="flex-1 px-2 font-mono text-sm text-[#0F172A] focus:outline-none"
          />
          <span className="font-mono text-sm text-[#94A3B8] select-none">/{flags}</span>
        </div>

        <div className="md:col-span-4 flex items-center justify-end gap-1.5">
          {[
            { f: 'g', title: 'Global' },
            { f: 'i', title: 'Ignore Case' },
            { f: 'm', title: 'Multiline' },
            { f: 'u', title: 'Unicode (Arabic)' },
          ].map(({ f, title }) => (
            <button
              key={f}
              type="button"
              title={title}
              onClick={() => toggleFlag(f)}
              className={`w-10 h-11 rounded-lg font-mono text-xs font-bold border transition-colors ${
                flags.includes(f)
                  ? 'bg-[#0F172A] text-white border-[#0F172A]'
                  : 'bg-white text-[#475569] border-[#CBD5E1]'
              }`}
            >
              {f}
            </button>
          ))}
        </div>
      </div>

      {/* Presets & Replace Toggle */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="text-[#64748B]">قوالب:</span>
          {REGEX_PRESETS.map((p) => (
            <button
              key={p.label}
              type="button"
              onClick={() => setPattern(p.pattern)}
              className="px-3 py-1.5 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] hover:bg-white text-[#334155]"
            >
              {p.label}
            </button>
          ))}
        </div>

        <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#0F172A] cursor-pointer">
          <input
            type="checkbox"
            checked={showReplace}
            onChange={(e) => setShowReplace(e.target.checked)}
            className="accent-[#2563EB]"
          />
          <span>تفعيل وضع الاستبدال (Replace)</span>
        </label>
      </div>

      {result.error && (
        <div dir="ltr" className="p-3 rounded-lg bg-[#FEF2F2] border border-[#FECACA] text-xs font-mono text-[#DC2626]">
          {result.error}
        </div>
      )}

      {/* Dual Pane */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="space-y-2">
          <label className="block text-xs font-semibold text-[#0F172A]">نص الاختبار</label>
          <textarea
            rows={6}
            value={sampleText}
            onChange={(e) => setSampleText(e.target.value)}
            className="w-full p-4 rounded-xl border border-[#CBD5E1] bg-white text-sm leading-relaxed focus:outline-none focus:border-[#2563EB]"
          />
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold text-[#0F172A]">النتائج المظللة</span>
            <span className="font-mono tabular-nums text-[#2563EB] font-semibold">
              {result.matches.length} تطابق
            </span>
          </div>
          <div className="w-full min-h-[158px] p-4 rounded-xl border border-[#E4E7EC] bg-[#F8FAFC] text-sm leading-relaxed whitespace-pre-wrap">
            {result.parts.map((part, idx) =>
              part.hit ? (
                <mark
                  key={idx}
                  className="bg-[#DBEAFE] text-[#1E40AF] px-1 rounded font-mono text-xs"
                >
                  {part.text}
                </mark>
              ) : (
                <span key={idx}>{part.text}</span>
              )
            )}
          </div>
        </div>
      </div>

      {/* Live Replace Box */}
      {showReplace && (
        <div className="p-5 rounded-xl border border-[#E4E7EC] bg-[#F8FAFC] space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex-1 min-w-[220px]">
              <label className="block text-xs font-semibold text-[#0F172A] mb-1">
                صيغة الاستبدال (تدعم $1 و $2)
              </label>
              <input
                type="text"
                dir="ltr"
                value={replacePattern}
                onChange={(e) => setReplacePattern(e.target.value)}
                className="w-full h-10 px-3 rounded-lg border border-[#CBD5E1] bg-white font-mono text-sm"
              />
            </div>
            <button
              type="button"
              onClick={copyReplaced}
              className="mt-5 inline-flex items-center gap-1.5 px-4 h-10 rounded-lg bg-[#0F172A] hover:bg-[#2563EB] text-white text-xs font-semibold"
            >
              {copiedReplace ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
              <span>{copiedReplace ? 'تم النسخ' : 'نسخ النص المستبدل'}</span>
            </button>
          </div>
          <div className="p-3.5 rounded-lg bg-white border border-[#E2E8F0] text-sm text-[#0F172A] whitespace-pre-wrap">
            {result.replaced}
          </div>
        </div>
      )}

      {/* Capture Groups Table */}
      {result.matches.length > 0 && (
        <div className="border border-[#E4E7EC] rounded-xl overflow-hidden">
          <div className="px-4 py-2.5 bg-[#F8FAFC] border-b border-[#E4E7EC] text-xs font-semibold text-[#0F172A]">
            تفاصيل التطابقات ومجموعات الالتقاط (Capture Groups)
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-right text-xs border-collapse">
              <thead className="bg-white border-b border-[#F1F5F9] text-[#64748B]">
                <tr>
                  <th className="px-4 py-2.5">#</th>
                  <th className="px-4 py-2.5">الموقع</th>
                  <th className="px-4 py-2.5">التطابق الكامل ($0)</th>
                  <th className="px-4 py-2.5">المجموعات ($1, $2...)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F1F5F9] bg-white font-mono">
                {result.matches.map((m, idx) => (
                  <tr key={idx}>
                    <td className="px-4 py-2.5 tabular-nums text-[#64748B]">{idx + 1}</td>
                    <td className="px-4 py-2.5 tabular-nums text-[#64748B] ltr-num">
                      {m.index}
                    </td>
                    <td className="px-4 py-2.5 text-[#0F172A] ltr-num">{m.match}</td>
                    <td className="px-4 py-2.5 text-[#2563EB] ltr-num">
                      {m.groups.length > 0 ? m.groups.join(' | ') : '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <div className="flex justify-end">
        <button
          type="button"
          onClick={() =>
            onSaveResult(
              `Regex (${result.matches.length} تطابق)`,
              `/${pattern}/${flags}\nMatches: ${result.matches.map((m) => m.match).join(', ')}`
            )
          }
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-[#CBD5E1] bg-white hover:bg-[#F8FAFC] text-xs font-semibold text-[#0F172A]"
        >
          <BookmarkPlus className="w-4 h-4" />
          <span>حفظ في السجل</span>
        </button>
      </div>
    </div>
  );
}
