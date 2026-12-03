import { ChangeEvent, useMemo, useState } from 'react';
import { BookmarkPlus, FileUp } from 'lucide-react';

interface ToolProps {
  onSaveResult: (title: string, content: string) => void;
}

const SAMPLE_OLD = `const config = {
  locale: "ar",
  theme: "light",
  timeout: 3000,
  retries: 2
};`;

const SAMPLE_NEW = `const config = {
  locale: "ar-SA",
  theme: "light",
  retryBackoff: true,
  timeout: 5000,
  retries: 2,
  cache: true
};`;

interface DiffLine {
  type: 'same' | 'added' | 'removed';
  text: string;
  oldLine?: number;
  newLine?: number;
}

// Longest Common Subsequence (LCS) line diff
function computeLcsDiff(aLines: string[], bLines: string[], ignoreSpace: boolean): DiffLine[] {
  const norm = (s: string) => (ignoreSpace ? s.trim() : s);
  const m = aLines.length;
  const n = bLines.length;

  const dp: number[][] = Array.from({ length: m + 1 }, () =>
    new Array<number>(n + 1).fill(0)
  );

  for (let i = m - 1; i >= 0; i--) {
    for (let j = n - 1; j >= 0; j--) {
      if (norm(aLines[i]) === norm(bLines[j])) {
        dp[i][j] = 1 + dp[i + 1][j + 1];
      } else {
        dp[i][j] = Math.max(dp[i + 1][j], dp[i][j + 1]);
      }
    }
  }

  const result: DiffLine[] = [];
  let i = 0;
  let j = 0;
  while (i < m && j < n) {
    if (norm(aLines[i]) === norm(bLines[j])) {
      result.push({ type: 'same', text: bLines[j], oldLine: i + 1, newLine: j + 1 });
      i++;
      j++;
    } else if (dp[i + 1][j] >= dp[i][j + 1]) {
      result.push({ type: 'removed', text: aLines[i], oldLine: i + 1 });
      i++;
    } else {
      result.push({ type: 'added', text: bLines[j], newLine: j + 1 });
      j++;
    }
  }

  while (i < m) {
    result.push({ type: 'removed', text: aLines[i], oldLine: i + 1 });
    i++;
  }
  while (j < n) {
    result.push({ type: 'added', text: bLines[j], newLine: j + 1 });
    j++;
  }

  return result;
}

export function TextDiffTool({ onSaveResult }: ToolProps) {
  const [original, setOriginal] = useState(SAMPLE_OLD);
  const [modified, setModified] = useState(SAMPLE_NEW);
  const [ignoreSpace, setIgnoreSpace] = useState(false);

  const diffData = useMemo(() => {
    const rows = computeLcsDiff(original.split('\n'), modified.split('\n'), ignoreSpace);
    const addedCount = rows.filter((r) => r.type === 'added').length;
    const removedCount = rows.filter((r) => r.type === 'removed').length;
    return { rows, addedCount, removedCount };
  }, [original, modified, ignoreSpace]);

  const handleUpload =
    (setter: (val: string) => void) => (e: ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === 'string') setter(reader.result);
      };
      reader.readAsText(file);
    };

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <label className="text-xs font-semibold text-[#0F172A]">النص الأصلي</label>
            <label className="inline-flex items-center gap-1 text-xs text-[#2563EB] cursor-pointer hover:underline">
              <FileUp className="w-3.5 h-3.5" />
              <span>رفع ملف</span>
              <input type="file" onChange={handleUpload(setOriginal)} className="sr-only" />
            </label>
          </div>
          <textarea
            rows={7}
            dir="ltr"
            value={original}
            onChange={(e) => setOriginal(e.target.value)}
            className="w-full p-3.5 rounded-xl border border-[#CBD5E1] bg-white font-mono text-xs leading-relaxed focus:outline-none focus:border-[#2563EB]"
          />
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <label className="text-xs font-semibold text-[#0F172A]">النص المعدل</label>
            <label className="inline-flex items-center gap-1 text-xs text-[#2563EB] cursor-pointer hover:underline">
              <FileUp className="w-3.5 h-3.5" />
              <span>رفع ملف</span>
              <input type="file" onChange={handleUpload(setModified)} className="sr-only" />
            </label>
          </div>
          <textarea
            rows={7}
            dir="ltr"
            value={modified}
            onChange={(e) => setModified(e.target.value)}
            className="w-full p-3.5 rounded-xl border border-[#CBD5E1] bg-white font-mono text-xs leading-relaxed focus:outline-none focus:border-[#2563EB]"
          />
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-4">
          <span className="font-mono tabular-nums text-[#16A34A] font-semibold">
            +{diffData.addedCount} مضاف
          </span>
          <span className="font-mono tabular-nums text-[#DC2626] font-semibold">
            -{diffData.removedCount} محذوف
          </span>
          <label className="inline-flex items-center gap-1.5 text-[#334155] cursor-pointer">
            <input
              type="checkbox"
              checked={ignoreSpace}
              onChange={(e) => setIgnoreSpace(e.target.checked)}
              className="accent-[#2563EB]"
            />
            <span>تجاهل المسافات الطرفية</span>
          </label>
        </div>

        <button
          type="button"
          onClick={() =>
            onSaveResult(
              `LCS Diff (+${diffData.addedCount} / -${diffData.removedCount})`,
              diffData.rows
                .map((r) => `${r.type === 'added' ? '+' : r.type === 'removed' ? '-' : ' '} ${r.text}`)
                .join('\n')
            )
          }
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#CBD5E1] bg-white hover:bg-[#F8FAFC] font-semibold text-[#0F172A]"
        >
          <BookmarkPlus className="w-4 h-4" />
          <span>حفظ نتيجة المقارنة</span>
        </button>
      </div>

      <div dir="ltr" className="rounded-xl border border-[#E4E7EC] bg-[#0B0F19] overflow-hidden font-mono text-xs">
        {diffData.rows.map((row, idx) => (
          <div
            key={idx}
            className={`px-4 py-1.5 flex items-center gap-3 ${
              row.type === 'added'
                ? 'bg-[#16A34A]/20 text-[#86EFAC]'
                : row.type === 'removed'
                  ? 'bg-[#DC2626]/20 text-[#FCA5A5]'
                  : 'text-[#CBD5E1]'
            }`}
          >
            <span className="w-6 text-right text-[#64748B] select-none tabular-nums">
              {row.oldLine ?? ''}
            </span>
            <span className="w-6 text-right text-[#64748B] select-none tabular-nums">
              {row.newLine ?? ''}
            </span>
            <span className="w-4 select-none font-bold">
              {row.type === 'added' ? '+' : row.type === 'removed' ? '-' : ' '}
            </span>
            <span className="whitespace-pre-wrap break-all">{row.text}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
