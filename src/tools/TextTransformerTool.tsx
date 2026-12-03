import { useMemo, useState } from 'react';
import { BookmarkPlus, Check, Copy, RotateCcw } from 'lucide-react';

interface ToolProps {
  onSaveResult: (title: string, content: string) => void;
}

const SAMPLE_TEXT = `مَرْحَباً بِكُمْ فِي مَنَصَّةِ مدارا MADARA.com!
تواصل معنا عبر security@madara.com أو زر https://madara.com
أدوات برمجية متكاملة
أدوات برمجية متكاملة
User Profile Settings`;

export function TextTransformerTool({ onSaveResult }: ToolProps) {
  const [source, setSource] = useState(SAMPLE_TEXT);
  const [output, setOutput] = useState(SAMPLE_TEXT);
  const [findStr, setFindStr] = useState('');
  const [replaceStr, setReplaceStr] = useState('');
  const [copied, setCopied] = useState(false);

  const stats = useMemo(() => {
    const words = output.trim() ? output.trim().split(/\s+/).length : 0;
    const charsNoSpace = output.replace(/\s/g, '').length;
    const lines = output ? output.split('\n').length : 0;
    const bytes = new Blob([output]).size;
    return { words, chars: output.length, charsNoSpace, lines, bytes };
  }, [output]);

  const applyTransform = (fn: (s: string) => string) => {
    setOutput(fn(output));
  };

  const handleFindReplace = () => {
    if (!findStr) return;
    setOutput((prev) => prev.split(findStr).join(replaceStr));
  };

  const extractEmails = (s: string) => {
    const found = s.match(/[\w.-]+@[\w.-]+\.[a-zA-Z]{2,}/g) ?? [];
    return found.length > 0 ? Array.from(new Set(found)).join('\n') : 'لم يتم العثور على بريد إلكتروني';
  };

  const extractUrls = (s: string) => {
    const found = s.match(/https?:\/\/[^\s]+/g) ?? [];
    return found.length > 0 ? Array.from(new Set(found)).join('\n') : 'لم يتم العثور على روابط';
  };

  const handleCopy = async () => {
    await navigator.clipboard?.writeText(output);
    setCopied(true);
    setTimeout(() => setCopied(false), 1600);
  };

  return (
    <div className="space-y-5">
      {/* Transform Actions */}
      <div className="flex flex-wrap gap-2">
        {[
          {
            label: 'إزالة التشكيل',
            fn: (s: string) => s.replace(/[\u064B-\u065F\u0670]/g, ''),
          },
          {
            label: 'توحيد الهمزات والياء',
            fn: (s: string) =>
              s
                .replace(/[\u064B-\u065F\u0670]/g, '')
                .replace(/[أإآ]/g, 'ا')
                .replace(/ى/g, 'ي')
                .replace(/ة/g, 'ه'),
          },
          {
            label: 'حذف التكرارات',
            fn: (s: string) => Array.from(new Set(s.split('\n'))).join('\n'),
          },
          {
            label: 'ترتيب أبجدي',
            fn: (s: string) =>
              [...s.split('\n')].sort((a, b) => a.localeCompare(b, 'ar')).join('\n'),
          },
          {
            label: 'استخراج الإيميلات',
            fn: extractEmails,
          },
          {
            label: 'استخراج الروابط',
            fn: extractUrls,
          },
          {
            label: 'camelCase',
            fn: (s: string) =>
              s
                .split('\n')
                .map((l) =>
                  l
                    .trim()
                    .toLowerCase()
                    .replace(/[^a-z0-9]+(.)/g, (_, c) => c.toUpperCase())
                )
                .join('\n'),
          },
          {
            label: 'kebab-slug',
            fn: (s: string) =>
              s
                .split('\n')
                .map((l) =>
                  l
                    .trim()
                    .toLowerCase()
                    .replace(/\s+/g, '-')
                    .replace(/[^\p{L}\p{N}-]+/gu, '')
                )
                .join('\n'),
          },
        ].map((btn) => (
          <button
            key={btn.label}
            type="button"
            onClick={() => applyTransform(btn.fn)}
            className="px-3 py-2 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] hover:bg-[#0F172A] hover:text-white text-xs font-medium text-[#0F172A] transition-colors"
          >
            {btn.label}
          </button>
        ))}
      </div>

      {/* Find & Replace Strip */}
      <div className="p-3.5 rounded-xl border border-[#E4E7EC] bg-[#F8FAFC] flex flex-wrap items-center gap-2.5">
        <input
          type="text"
          value={findStr}
          onChange={(e) => setFindStr(e.target.value)}
          placeholder="ابحث عن نص..."
          className="flex-1 min-w-[140px] h-9 px-3 rounded-lg border border-[#CBD5E1] bg-white text-xs"
        />
        <input
          type="text"
          value={replaceStr}
          onChange={(e) => setReplaceStr(e.target.value)}
          placeholder="استبدل بـ..."
          className="flex-1 min-w-[140px] h-9 px-3 rounded-lg border border-[#CBD5E1] bg-white text-xs"
        />
        <button
          type="button"
          onClick={handleFindReplace}
          className="h-9 px-4 rounded-lg bg-[#0F172A] hover:bg-[#2563EB] text-white text-xs font-semibold transition-colors"
        >
          استبدال الكل
        </button>
        <button
          type="button"
          onClick={() => setOutput(source)}
          className="h-9 px-3 rounded-lg border border-[#CBD5E1] bg-white text-xs text-[#475569] inline-flex items-center gap-1"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>إعادة للأصل</span>
        </button>
      </div>

      {/* Non-Destructive Dual Panes */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="space-y-1.5">
          <label className="block text-xs font-semibold text-[#0F172A]">النص الأصلي</label>
          <textarea
            rows={9}
            value={source}
            onChange={(e) => {
              setSource(e.target.value);
              setOutput(e.target.value);
            }}
            className="w-full p-4 rounded-xl border border-[#CBD5E1] bg-white text-sm leading-relaxed focus:outline-none focus:border-[#2563EB]"
          />
        </div>

        <div className="space-y-1.5">
          <label className="block text-xs font-semibold text-[#0F172A]">النص المعالج</label>
          <textarea
            rows={9}
            value={output}
            onChange={(e) => setOutput(e.target.value)}
            className="w-full p-4 rounded-xl border border-[#E4E7EC] bg-[#F8FAFC] text-sm leading-relaxed focus:outline-none focus:border-[#2563EB]"
          />
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3 text-xs font-mono text-[#64748B] tabular-nums">
          <span>{stats.words} كلمة</span>
          <span>·</span>
          <span>{stats.chars} حرف</span>
          <span>·</span>
          <span>{stats.charsNoSpace} بدون مسافات</span>
          <span>·</span>
          <span>{stats.lines} أسطر</span>
          <span>·</span>
          <span className="ltr-num">{stats.bytes} B</span>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => onSaveResult('نص معالج', output)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-[#CBD5E1] bg-white hover:bg-[#F8FAFC] text-xs font-semibold text-[#0F172A]"
          >
            <BookmarkPlus className="w-4 h-4" />
            <span>حفظ</span>
          </button>
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] text-xs font-semibold text-white"
          >
            {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
            <span>{copied ? 'تم النسخ' : 'نسخ النتيجة'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
