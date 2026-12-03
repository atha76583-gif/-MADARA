import { useMemo, useState } from 'react';
import { ArrowUp, Check, Copy, Save, ShieldAlert, ShieldCheck } from 'lucide-react';

interface PayloadEncoderLabToolProps {
  onSaveResult: (title: string, content: string) => void;
}

function utf8ToBase64(str: string): string {
  const bytes = new TextEncoder().encode(str);
  let bin = '';
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  return btoa(bin);
}

function base64ToUtf8(b64: string): string {
  const clean = b64.trim().replace(/-/g, '+').replace(/_/g, '/');
  const pad = clean.length % 4 === 0 ? clean : clean + '='.repeat(4 - (clean.length % 4));
  const bin = atob(pad);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return new TextDecoder().decode(bytes);
}

function caesarShift(str: string, shift: number): string {
  return str.replace(/[a-zA-Z]/g, (ch) => {
    const base = ch <= 'Z' ? 65 : 97;
    return String.fromCharCode(((ch.charCodeAt(0) - base + shift + 26) % 26) + base);
  });
}

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function PayloadEncoderLabTool({ onSaveResult }: PayloadEncoderLabToolProps) {
  const [tab, setTab] = useState<'codec' | 'audit'>('codec');
  const [input, setInput] = useState('<script>alert("MADARA_XSS_TEST")</script>');
  const [caesarKey, setCaesarKey] = useState(13);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const encodings = useMemo(() => {
    const bytes = new TextEncoder().encode(input);
    const hex = Array.from(bytes)
      .map((b) => `\\x${b.toString(16).padStart(2, '0')}`)
      .join('');
    const binary = Array.from(bytes)
      .map((b) => b.toString(2).padStart(8, '0'))
      .join(' ');
    const unicode = Array.from(input)
      .map((ch) => `\\u${ch.charCodeAt(0).toString(16).padStart(4, '0')}`)
      .join('');

    let b64 = '';
    try {
      b64 = utf8ToBase64(input);
    } catch {
      b64 = '';
    }
    const b64Url = b64.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');

    return [
      { id: 'url', title: 'URL Encode', value: encodeURIComponent(input) },
      { id: 'url2', title: 'Double URL Encode', value: encodeURIComponent(encodeURIComponent(input)) },
      { id: 'b64', title: 'Base64 (UTF-8)', value: b64 },
      { id: 'b64url', title: 'Base64URL (JWT Safe)', value: b64Url },
      { id: 'html', title: 'HTML Entities', value: escapeHtml(input) },
      { id: 'hex', title: 'Hex Bytes (\\xXX)', value: hex },
      { id: 'unicode', title: 'Unicode Escape (\\uXXXX)', value: unicode },
      { id: 'rot', title: `Caesar / ROT-${caesarKey}`, value: caesarShift(input, caesarKey) },
      { id: 'bin', title: 'Binary (8-bit)', value: binary },
    ];
  }, [input, caesarKey]);

  const decodeAttempts = useMemo(() => {
    const attempts: { label: string; value: string }[] = [];
    try {
      const decUrl = decodeURIComponent(input);
      if (decUrl !== input) attempts.push({ label: 'فك URL Decode', value: decUrl });
    } catch {
      // ignore
    }
    try {
      if (/^[A-Za-z0-9+/=_-]{4,}$/.test(input.trim())) {
        const decB64 = base64ToUtf8(input);
        attempts.push({ label: 'فك Base64', value: decB64 });
      }
    } catch {
      // ignore
    }
    if (/\\u[0-9a-fA-F]{4}/.test(input)) {
      const decUni = input.replace(/\\u([0-9a-fA-F]{4})/g, (_, h) =>
        String.fromCharCode(parseInt(h, 16))
      );
      attempts.push({ label: 'فك Unicode', value: decUni });
    }
    if (/\\x[0-9a-fA-F]{2}/.test(input)) {
      const matches = input.match(/\\x([0-9a-fA-F]{2})/g) ?? [];
      const bytes = new Uint8Array(matches.map((m) => parseInt(m.slice(2), 16)));
      attempts.push({ label: 'فك Hex Bytes', value: new TextDecoder().decode(bytes) });
    }
    return attempts;
  }, [input]);

  const riskFindings = useMemo(() => {
    const list: string[] = [];
    const lower = input.toLowerCase();
    if (/<script[\s>]|<\/script>/i.test(lower)) list.push('وسم تنفيذ برمجي مباشر (<script>)');
    if (/\bon(error|load|click|mouseover|focus)\s*=/i.test(lower))
      list.push('معالج أحداث HTML خطير (Inline Event Handler)');
    if (/javascript:|vbscript:|data:text\/html/i.test(lower))
      list.push('بروتوكول تنفيذ سطري غير آمن');
    if (/union\s+select|or\s+1=1|;\s*drop\s+table|--\s*$/i.test(lower))
      list.push('محاولة حقن قواعد بيانات SQL Injection');
    if (/\.\.\/|\.\.\\/.test(lower)) list.push('نمط اختراق المسارات Directory Traversal');
    return list;
  }, [input]);

  const copyText = async (id: string, text: string) => {
    await navigator.clipboard?.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1400);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1 p-1 bg-[#F1F5F9] rounded-xl">
          <button
            type="button"
            onClick={() => setTab('codec')}
            className={`px-4 py-2 rounded-lg text-xs font-semibold transition-colors ${
              tab === 'codec' ? 'bg-white text-[#0F172A] shadow-sm' : 'text-[#475569]'
            }`}
          >
            محول الحمولات والتشفير المتعدد
          </button>
          <button
            type="button"
            onClick={() => setTab('audit')}
            className={`px-4 py-2 rounded-lg text-xs font-semibold transition-colors ${
              tab === 'audit' ? 'bg-white text-[#0F172A] shadow-sm' : 'text-[#475569]'
            }`}
          >
            فحص وتحييد XSS / SQLi
          </button>
        </div>

        <button
          type="button"
          onClick={() =>
            onSaveResult(
              'مخرجات مختبر الحمولات',
              encodings.map((e) => `[${e.title}]\n${e.value}`).join('\n\n')
            )
          }
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#0F172A] text-white text-xs font-medium"
        >
          <Save className="w-3.5 h-3.5" />
          <span>حفظ في السجل</span>
        </button>
      </div>

      <div className="space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <label className="text-xs font-semibold text-[#334155]">
            النص أو الحمولة البرمجية (Input Payload):
          </label>
          <div className="flex items-center gap-2 text-xs">
            <span className="text-[#64748B]">إزاحة ROT:</span>
            <input
              type="number"
              min={1}
              max={25}
              value={caesarKey}
              onChange={(e) => setCaesarKey(Math.min(25, Math.max(1, Number(e.target.value) || 13)))}
              className="w-14 h-7 px-2 rounded border border-[#E2E8F0] font-mono text-xs tabular-nums"
            />
          </div>
        </div>
        <textarea
          dir="ltr"
          rows={3}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          className="w-full p-3.5 rounded-xl border border-[#E2E8F0] bg-[#0B0F19] text-[#E2E8F0] font-mono text-xs"
        />
      </div>

      {decodeAttempts.length > 0 && (
        <div className="p-4 rounded-xl border border-[#BFDBFE] bg-[#EFF6FF] space-y-2">
          <div className="text-xs font-bold text-[#1D4ED8]">
            تم اكتشاف طبقات ترميز قابلة للفك تلقائياً:
          </div>
          {decodeAttempts.map((d) => (
            <div
              key={d.label}
              className="flex flex-wrap items-center justify-between gap-2 bg-white px-3 py-2 rounded-lg border border-[#DBEAFE]"
            >
              <div className="min-w-0 flex-1">
                <span className="text-[11px] font-semibold text-[#2563EB] ml-2">{d.label}:</span>
                <code dir="ltr" className="font-mono text-xs text-[#0F172A] break-all">
                  {d.value}
                </code>
              </div>
              <button
                type="button"
                onClick={() => setInput(d.value)}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-[#2563EB] text-white text-[11px] font-medium shrink-0"
              >
                <ArrowUp className="w-3 h-3" />
                <span>تطبيق كمدخل</span>
              </button>
            </div>
          ))}
        </div>
      )}

      {tab === 'codec' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {encodings.map((enc) => (
            <div
              key={enc.id}
              className="p-4 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] space-y-2"
            >
              <div className="flex items-center justify-between">
                <span className="font-mono text-xs font-bold text-[#0F172A] ltr-num">
                  {enc.title}
                </span>
                <button
                  type="button"
                  onClick={() => copyText(enc.id, enc.value)}
                  className="inline-flex items-center gap-1 text-xs text-[#2563EB] font-medium"
                >
                  {copiedId === enc.id ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedId === enc.id ? 'تم النسخ' : 'نسخ'}</span>
                </button>
              </div>
              <pre
                dir="ltr"
                className="p-2.5 rounded-lg bg-white border border-[#E2E8F0] font-mono text-[11px] text-[#334155] whitespace-pre-wrap break-all max-h-28 overflow-y-auto"
              >
                {enc.value}
              </pre>
            </div>
          ))}
        </div>
      ) : (
        <div className="space-y-4">
          <div
            className={`p-4 rounded-xl border flex items-start gap-3 ${
              riskFindings.length > 0
                ? 'border-[#FECACA] bg-[#FEF2F2]'
                : 'border-[#BBF7D0] bg-[#F0FDF4]'
            }`}
          >
            {riskFindings.length > 0 ? (
              <ShieldAlert className="w-5 h-5 text-[#DC2626] shrink-0 mt-0.5" />
            ) : (
              <ShieldCheck className="w-5 h-5 text-[#16A34A] shrink-0 mt-0.5" />
            )}
            <div className="space-y-1">
              <div className="text-xs font-bold text-[#0F172A]">
                {riskFindings.length > 0
                  ? `تم رصد ${riskFindings.length} أنماط حقن أو تنفيذ خطرة:`
                  : 'لم يتم رصد تواقيع حقن XSS أو SQLi شائعة في النص.'}
              </div>
              {riskFindings.map((f) => (
                <div key={f} className="text-xs text-[#991B1B]">
                  · {f}
                </div>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="p-4 rounded-xl border border-[#E2E8F0] bg-white space-y-2">
              <div className="text-xs font-bold text-[#0F172A]">
                المخرج الآمن داخل HTML (Sanitized)
              </div>
              <pre dir="ltr" className="p-3 rounded-lg bg-[#0B0F19] text-[#86EFAC] font-mono text-xs break-all whitespace-pre-wrap">
                {escapeHtml(input)}
              </pre>
            </div>

            <div className="p-4 rounded-xl border border-[#E2E8F0] bg-white space-y-2">
              <div className="text-xs font-bold text-[#0F172A]">
                الاستعلام المعامل الآمن لـ SQL (Parameterized)
              </div>
              <pre dir="ltr" className="p-3 rounded-lg bg-[#0B0F19] text-[#93C5FD] font-mono text-xs break-all whitespace-pre-wrap">
                {`db.query("SELECT * FROM records WHERE payload = $1", [${JSON.stringify(input)}]);`}
              </pre>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
