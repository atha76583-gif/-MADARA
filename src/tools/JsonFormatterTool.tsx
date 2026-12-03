import { ChangeEvent, useMemo, useState } from 'react';
import {
  BookmarkPlus,
  Check,
  ChevronDown,
  ChevronLeft,
  Copy,
  Download,
  FileUp,
  Trash2,
} from 'lucide-react';

interface ToolProps {
  onSaveResult: (title: string, content: string) => void;
}

type OutputMode = 'formatted' | 'minified' | 'tree' | 'typescript' | 'csv';

const SAMPLE_JSON = `[
  {
    "id": 101,
    "name": "مدارا · MADARA.com JSON Studio",
    "active": true,
    "latencyMs": 0,
    "tags": ["parser", "typescript", "csv"]
  },
  {
    "id": 102,
    "name": "مختبر التشفير",
    "active": true,
    "latencyMs": 1.2,
    "tags": ["sha256", "jwt"]
  }
]`;

function sortObjectKeys(val: unknown): unknown {
  if (Array.isArray(val)) return val.map(sortObjectKeys);
  if (val && typeof val === 'object') {
    return Object.keys(val)
      .sort()
      .reduce<Record<string, unknown>>((acc, key) => {
        acc[key] = sortObjectKeys((val as Record<string, unknown>)[key]);
        return acc;
      }, {});
  }
  return val;
}

function generateTsInterfaces(data: unknown, rootName = 'RootItem'): string {
  const interfaces: string[] = [];
  const seen = new Set<string>();

  const toPascal = (s: string) =>
    s
      .replace(/[^a-zA-Z0-9]+(.)/g, (_, c) => c.toUpperCase())
      .replace(/^(.)/, (_, c) => c.toUpperCase()) || 'Entity';

  const inferType = (val: unknown, nameHint: string): string => {
    if (val === null) return 'null';
    if (Array.isArray(val)) {
      if (val.length === 0) return 'unknown[]';
      const itemType = inferType(val[0], nameHint);
      return `${itemType}[]`;
    }
    if (typeof val === 'object') {
      const ifaceName = toPascal(nameHint);
      if (!seen.has(ifaceName)) {
        seen.add(ifaceName);
        const entries = Object.entries(val as Record<string, unknown>);
        const lines = entries.map(([k, v]) => {
          const safeKey = /^[a-zA-Z_$][a-zA-Z0-9_$]*$/.test(k) ? k : `"${k}"`;
          return `  ${safeKey}: ${inferType(v, k)};`;
        });
        interfaces.push(`export interface ${ifaceName} {\n${lines.join('\n')}\n}`);
      }
      return ifaceName;
    }
    return typeof val;
  };

  const rootType = inferType(data, rootName);
  if (Array.isArray(data)) {
    return `${interfaces.reverse().join('\n\n')}\n\nexport type RootResponse = ${rootType};`.trim();
  }
  return interfaces.reverse().join('\n\n');
}

function convertToCsv(data: unknown): { csv: string; error: string | null } {
  const arr = Array.isArray(data)
    ? data
    : data && typeof data === 'object'
      ? [data]
      : null;

  if (!arr || arr.length === 0 || typeof arr[0] !== 'object' || arr[0] === null) {
    return {
      csv: '',
      error: 'يتطلب التصدير إلى CSV مصفوفة من الكائنات (Array of Objects) أو كائناً واحداً.',
    };
  }

  const headers = Array.from(
    new Set(
      arr.flatMap((row) =>
        row && typeof row === 'object' ? Object.keys(row as Record<string, unknown>) : []
      )
    )
  );

  const escapeCell = (val: unknown) => {
    const str =
      val === null || val === undefined
        ? ''
        : typeof val === 'object'
          ? JSON.stringify(val)
          : String(val);
    return `"${str.replace(/"/g, '""')}"`;
  };

  const lines = [
    headers.map(escapeCell).join(','),
    ...arr.map((row) =>
      headers
        .map((h) => escapeCell((row as Record<string, unknown>)[h]))
        .join(',')
    ),
  ];

  return { csv: lines.join('\n'), error: null };
}

function JsonTreeNode({ label, value }: { label?: string; value: unknown }) {
  const [expanded, setExpanded] = useState(true);
  const isObject = value !== null && typeof value === 'object';

  if (!isObject) {
    const colorClass =
      typeof value === 'string'
        ? 'text-[#86EFAC]'
        : typeof value === 'number'
          ? 'text-[#38BDF8]'
          : typeof value === 'boolean'
            ? 'text-[#FBBF24]'
            : 'text-[#94A3B8]';

    return (
      <div className="py-0.5 pl-4 font-mono text-xs flex items-start gap-2">
        {label !== undefined && <span className="text-[#CBD5E1]">{label}:</span>}
        <span className={colorClass}>
          {typeof value === 'string' ? `"${value}"` : String(value)}
        </span>
      </div>
    );
  }

  const isArr = Array.isArray(value);
  const entries = isArr
    ? (value as unknown[]).map((v, i) => [String(i), v] as const)
    : Object.entries(value as Record<string, unknown>);

  return (
    <div className="py-0.5 pl-3 font-mono text-xs">
      <button
        type="button"
        onClick={() => setExpanded((e) => !e)}
        className="inline-flex items-center gap-1.5 text-[#E2E8F0] hover:text-[#38BDF8]"
      >
        {expanded ? (
          <ChevronDown className="w-3.5 h-3.5" />
        ) : (
          <ChevronLeft className="w-3.5 h-3.5" />
        )}
        {label !== undefined && <span className="text-[#93C5FD]">{label}:</span>}
        <span className="text-[#94A3B8]">
          {isArr ? `Array(${entries.length})` : `Object{${entries.length}}`}
        </span>
      </button>
      {expanded && (
        <div className="border-l border-white/10 ml-2 pl-2 mt-0.5">
          {entries.map(([k, v]) => (
            <JsonTreeNode key={k} label={k} value={v} />
          ))}
        </div>
      )}
    </div>
  );
}

export function JsonFormatterTool({ onSaveResult }: ToolProps) {
  const [input, setInput] = useState(SAMPLE_JSON);
  const [mode, setMode] = useState<OutputMode>('formatted');
  const [indent, setIndent] = useState<2 | 4>(2);
  const [sortKeys, setSortKeys] = useState(false);
  const [copied, setCopied] = useState(false);

  const parsed = useMemo(() => {
    if (!input.trim()) {
      return { valid: true, data: null, error: null, formatted: '', keys: 0, bytes: 0 };
    }
    try {
      const raw = JSON.parse(input);
      const data = sortKeys ? sortObjectKeys(raw) : raw;
      const formatted =
        mode === 'minified' ? JSON.stringify(data) : JSON.stringify(data, null, indent);

      const countKeys = (v: unknown): number => {
        if (Array.isArray(v)) return v.reduce((s, item) => s + countKeys(item), 0);
        if (v && typeof v === 'object') {
          return Object.entries(v).reduce((s, [, child]) => s + 1 + countKeys(child), 0);
        }
        return 0;
      };

      return {
        valid: true,
        data,
        error: null,
        formatted,
        keys: countKeys(data),
        bytes: new Blob([formatted]).size,
      };
    } catch (err) {
      return {
        valid: false,
        data: null,
        error: err instanceof Error ? err.message : 'صيغة JSON غير صالحة',
        formatted: '',
        keys: 0,
        bytes: 0,
      };
    }
  }, [input, indent, mode, sortKeys]);

  const tsOutput = useMemo(() => {
    if (!parsed.valid || parsed.data === null) return '';
    return generateTsInterfaces(parsed.data);
  }, [parsed]);

  const csvResult = useMemo(() => {
    if (!parsed.valid || parsed.data === null) return { csv: '', error: null };
    return convertToCsv(parsed.data);
  }, [parsed]);

  const activeTextOutput =
    mode === 'typescript'
      ? tsOutput
      : mode === 'csv'
        ? csvResult.csv
        : parsed.formatted;

  const handleCopy = async () => {
    if (!activeTextOutput) return;
    await navigator.clipboard?.writeText(activeTextOutput);
    setCopied(true);
    setTimeout(() => setCopied(false), 1600);
  };

  const handleFileUpload = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') setInput(reader.result);
    };
    reader.readAsText(file);
  };

  const handleDownloadOutput = () => {
    if (!activeTextOutput) return;
    const ext = mode === 'typescript' ? 'ts' : mode === 'csv' ? 'csv' : 'json';
    const blob = new Blob([activeTextOutput], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `midar-output.${ext}`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-5">
      {/* Mode & Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#E4E7EC]">
        <div className="flex flex-wrap items-center gap-1.5 p-1 rounded-xl bg-[#F1F5F9]">
          {[
            { id: 'formatted', label: 'تنسيق JSON' },
            { id: 'minified', label: 'ضغط Minify' },
            { id: 'tree', label: 'شجرة تفاعلية' },
            { id: 'typescript', label: 'توليد TypeScript' },
            { id: 'csv', label: 'تصدير CSV' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setMode(tab.id as OutputMode)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                mode === tab.id
                  ? 'bg-white text-[#0F172A] shadow-sm font-semibold'
                  : 'text-[#475569] hover:text-[#0F172A]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#E2E8F0] bg-white hover:bg-[#F8FAFC] text-xs font-medium text-[#334155] cursor-pointer">
            <FileUp className="w-3.5 h-3.5" />
            <span>رفع .json</span>
            <input type="file" accept=".json,.txt" onChange={handleFileUpload} className="sr-only" />
          </label>

          <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#E2E8F0] bg-white text-xs text-[#334155] cursor-pointer select-none">
            <input
              type="checkbox"
              checked={sortKeys}
              onChange={(e) => setSortKeys(e.target.checked)}
              className="accent-[#2563EB]"
            />
            <span>ترتيب المفاتيح</span>
          </label>

          {mode === 'formatted' && (
            <select
              value={indent}
              onChange={(e) => setIndent(Number(e.target.value) as 2 | 4)}
              aria-label="المسافة البادئة"
              className="h-9 px-2.5 rounded-lg border border-[#CBD5E1] bg-white text-xs font-mono"
            >
              <option value={2}>2 Spaces</option>
              <option value={4}>4 Spaces</option>
            </select>
          )}

          <button
            type="button"
            onClick={() => setInput(SAMPLE_JSON)}
            className="px-3 py-2 rounded-lg border border-[#E2E8F0] text-xs font-medium text-[#334155] hover:bg-[#F8FAFC]"
          >
            نموذج
          </button>

          <button
            type="button"
            onClick={() => setInput('')}
            aria-label="مسح"
            className="p-2 rounded-lg border border-[#E2E8F0] text-[#64748B] hover:text-[#DC2626]"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Dual Viewport */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs text-[#64748B]">
            <span className="font-semibold text-[#0F172A]">بيانات الإدخال (JSON Input)</span>
            <span className="font-mono tabular-nums ltr-num">
              {input.split('\n').length} lines · {input.length} chars
            </span>
          </div>
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            dir="ltr"
            spellCheck={false}
            placeholder='[{"id": 1, "name": "item"}]'
            className="w-full h-96 p-4 rounded-xl border border-[#CBD5E1] bg-white font-mono text-xs sm:text-sm text-[#0F172A] leading-relaxed focus:outline-none focus:border-[#2563EB] resize-none"
          />
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold text-[#0F172A]">
              {mode === 'tree'
                ? 'المستعرض الشجري التفاعلي'
                : mode === 'typescript'
                  ? 'واجهات TypeScript المولدة'
                  : mode === 'csv'
                    ? 'جدول البيانات CSV'
                    : 'النتيجة المفحوصة'}
            </span>
            <span className="font-mono tabular-nums text-[#64748B] ltr-num">
              {parsed.valid ? `${parsed.keys} keys · ${parsed.bytes} B` : 'Parse Error'}
            </span>
          </div>

          {!parsed.valid ? (
            <div
              dir="ltr"
              className="w-full h-96 p-5 rounded-xl bg-[#FEF2F2] border border-[#FECACA] text-[#991B1B] font-mono text-xs sm:text-sm"
            >
              <div className="font-bold mb-2">JSON Syntax Error:</div>
              <div>{parsed.error}</div>
            </div>
          ) : mode === 'tree' ? (
            <div
              dir="ltr"
              className="w-full h-96 p-4 rounded-xl bg-[#0B0F19] border border-[#1E293B] overflow-auto"
            >
              {parsed.data !== null ? (
                <JsonTreeNode value={parsed.data} />
              ) : (
                <span className="font-mono text-xs text-[#64748B]">Empty JSON</span>
              )}
            </div>
          ) : mode === 'csv' && csvResult.error ? (
            <div className="w-full h-96 p-5 rounded-xl bg-[#FFFBEB] border border-[#FDE68A] text-[#92400E] text-sm">
              {csvResult.error}
            </div>
          ) : (
            <pre
              dir="ltr"
              className="w-full h-96 p-4 rounded-xl bg-[#0B0F19] text-[#E2E8F0] font-mono text-xs sm:text-sm leading-relaxed overflow-auto border border-[#1E293B]"
            >
              {activeTextOutput || '// أدخل بيانات JSON صالحة في الجانب المقابل'}
            </pre>
          )}
        </div>
      </div>

      {/* Bottom Actions */}
      <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
        <div className="text-xs font-medium">
          {parsed.valid ? (
            <span className="text-[#16A34A]">
              صيغة JSON سليمة وجاهزة للنسخ أو التحويل
            </span>
          ) : (
            <span className="text-[#DC2626]">يوجد خطأ في تركيب JSON</span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            disabled={!activeTextOutput}
            onClick={handleDownloadOutput}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-[#CBD5E1] bg-white hover:bg-[#F8FAFC] disabled:opacity-50 text-xs font-semibold text-[#0F172A]"
          >
            <Download className="w-4 h-4" />
            <span>تنزيل الملف</span>
          </button>

          <button
            type="button"
            disabled={!activeTextOutput}
            onClick={() => onSaveResult(`مخرجات JSON (${mode})`, activeTextOutput)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-[#CBD5E1] bg-white hover:bg-[#F8FAFC] disabled:opacity-50 text-xs font-semibold text-[#0F172A]"
          >
            <BookmarkPlus className="w-4 h-4" />
            <span>حفظ في السجل</span>
          </button>

          <button
            type="button"
            disabled={!activeTextOutput}
            onClick={handleCopy}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] disabled:opacity-50 text-xs font-semibold text-white transition-colors"
          >
            {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
            <span>{copied ? 'تم النسخ' : 'نسخ النتيجة'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
