import { useState } from 'react';
import { BookmarkPlus, Check, Copy, Play, RotateCcw } from 'lucide-react';
import { SoftwareTool } from '../types/tools';

interface CustomToolRunnerProps {
  tool: SoftwareTool;
  onSaveResult: (title: string, content: string) => void;
}

export function runScriptInWorker(scriptBody: string, input: string): Promise<string> {
  return new Promise((resolve, reject) => {
    const workerCode = `
      self.onmessage = function(e) {
        try {
          const fn = new Function('input', e.data.scriptBody);
          const result = fn(e.data.input);
          self.postMessage({ ok: true, result: result === undefined ? '' : typeof result === 'string' ? result : JSON.stringify(result, null, 2) });
        } catch (err) {
          self.postMessage({ ok: false, error: err && err.message ? err.message : String(err) });
        }
      };
    `;
    const blob = new Blob([workerCode], { type: 'application/javascript' });
    const url = URL.createObjectURL(blob);
    const worker = new Worker(url);

    const timer = setTimeout(() => {
      worker.terminate();
      URL.revokeObjectURL(url);
      reject(new Error('انتهت مهلة تنفيذ السكربت (2 ثانية)'));
    }, 2000);

    worker.onmessage = (ev) => {
      clearTimeout(timer);
      worker.terminate();
      URL.revokeObjectURL(url);
      if (ev.data.ok) {
        resolve(ev.data.result);
      } else {
        reject(new Error(ev.data.error));
      }
    };

    worker.onerror = (ev) => {
      clearTimeout(timer);
      worker.terminate();
      URL.revokeObjectURL(url);
      reject(new Error(ev.message || 'خطأ في تشغيل السكربت'));
    };

    worker.postMessage({ scriptBody, input });
  });
}

export function CustomToolRunner({ tool, onSaveResult }: CustomToolRunnerProps) {
  const [input, setInput] = useState('');
  const [output, setOutput] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [running, setRunning] = useState(false);
  const [copied, setCopied] = useState(false);
  const [iframeKey, setIframeKey] = useState(0);

  if (tool.customKind === 'html') {
    return (
      <div className="space-y-4">
        <div className="flex items-center justify-between text-xs text-[#64748B]">
          <span>بيئة تشغيل HTML معزولة (Sandboxed Viewport)</span>
          <button
            type="button"
            onClick={() => setIframeKey((k) => k + 1)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#CBD5E1] bg-white text-[#0F172A] hover:bg-[#F8FAFC]"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>إعادة تشغيل الأداة</span>
          </button>
        </div>

        <iframe
          key={iframeKey}
          title={tool.name}
          sandbox="allow-scripts allow-forms"
          srcDoc={tool.customHtml || ''}
          className="w-full h-[500px] rounded-xl border border-[#CBD5E1] bg-white"
        />
      </div>
    );
  }

  const handleRun = async () => {
    setRunning(true);
    setError(null);
    try {
      const res = await runScriptInWorker(tool.customScript || 'return input;', input);
      setOutput(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'خطأ غير متوقع');
    } finally {
      setRunning(false);
    }
  };

  const handleCopy = async () => {
    if (!output) return;
    await navigator.clipboard?.writeText(output);
    setCopied(true);
    setTimeout(() => setCopied(false), 1600);
  };

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="space-y-2">
          <label className="block text-xs font-semibold text-[#0F172A]">البيانات المدخلة</label>
          <textarea
            rows={9}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={tool.customInputPlaceholder || 'أدخل البيانات أو النص هنا...'}
            className="w-full p-4 rounded-xl border border-[#CBD5E1] bg-white font-mono text-xs sm:text-sm focus:outline-none focus:border-[#2563EB]"
          />
        </div>

        <div className="space-y-2">
          <label className="block text-xs font-semibold text-[#0F172A]">النتيجة</label>
          {error ? (
            <div dir="ltr" className="w-full h-[228px] p-4 rounded-xl bg-[#FEF2F2] border border-[#FECACA] text-[#DC2626] font-mono text-xs">
              {error}
            </div>
          ) : (
            <pre
              dir="auto"
              className="w-full h-[228px] p-4 rounded-xl bg-[#0B0F19] text-[#E2E8F0] font-mono text-xs sm:text-sm overflow-auto border border-[#1E293B]"
            >
              {output || '// اضغط "تشغيل الأداة" لتنفيذ السكربت'}
            </pre>
          )}
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={handleRun}
          disabled={running}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-xs sm:text-sm font-semibold transition-colors"
        >
          <Play className="w-4 h-4" />
          <span>{running ? 'جاري التنفيذ...' : 'تشغيل الأداة'}</span>
        </button>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            disabled={!output}
            onClick={() => onSaveResult(tool.name, output)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-[#CBD5E1] bg-white hover:bg-[#F8FAFC] disabled:opacity-50 text-xs font-semibold text-[#0F172A]"
          >
            <BookmarkPlus className="w-4 h-4" />
            <span>حفظ في السجل</span>
          </button>
          <button
            type="button"
            disabled={!output}
            onClick={handleCopy}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#0F172A] hover:bg-[#2563EB] disabled:opacity-50 text-xs font-semibold text-white"
          >
            {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
            <span>{copied ? 'تم النسخ' : 'نسخ'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
