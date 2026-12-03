import { useCallback, useEffect, useMemo, useState } from 'react';
import { BookmarkPlus, Check, Copy, RefreshCw } from 'lucide-react';

interface ToolProps {
  onSaveResult: (title: string, content: string) => void;
}

const SAMPLE_JWT =
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiJ1c2VyXzEwNCIsIm5hbWUiOiLZhdi12LPZhSDZhdik2KfYsSIsInJvbGUiOiJhZG1pbiIsImlhdCI6MTczMzE4NDAwMCwiZXhwIjoxNzk2Mjc4MzAwfQ.signature_placeholder';

function decodeBase64UrlUtf8(str: string): string {
  const base64 = str.replace(/-/g, '+').replace(/_/g, '/');
  const padded = base64 + '='.repeat((4 - (base64.length % 4)) % 4);
  const bin = atob(padded);
  const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
  return new TextDecoder().decode(bytes);
}

export function PasswordHashTool({ onSaveResult }: ToolProps) {
  const [activeTab, setActiveTab] = useState<'password' | 'hashes' | 'jwt'>('password');

  // Password Generator State
  const [length, setLength] = useState(20);
  const [useUpper, setUseUpper] = useState(true);
  const [useLower, setUseLower] = useState(true);
  const [useNumbers, setUseNumbers] = useState(true);
  const [useSymbols, setUseSymbols] = useState(true);
  const [password, setPassword] = useState('');
  const [copiedPwd, setCopiedPwd] = useState(false);

  // Hash & Base64 State
  const [hashInput, setHashInput] = useState('مرحباً بك في منصة مدارا MADARA.com');
  const [hashes, setHashes] = useState<Record<string, string>>({});
  const [base64Encoded, setBase64Encoded] = useState('');
  const [base64DecodeInput, setBase64DecodeInput] = useState('');
  const [base64Decoded, setBase64Decoded] = useState<{ text: string; error: string | null }>({
    text: '',
    error: null,
  });

  // JWT Inspector State
  const [jwtToken, setJwtToken] = useState(SAMPLE_JWT);

  const generatePassword = useCallback(() => {
    let charset = '';
    if (useUpper) charset += 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
    if (useLower) charset += 'abcdefghijklmnopqrstuvwxyz';
    if (useNumbers) charset += '0123456789';
    if (useSymbols) charset += '!@#$%^&*()-_=+[]{}';
    if (!charset) charset = 'abcdefghijklmnopqrstuvwxyz0123456789';

    const array = new Uint32Array(length);
    crypto.getRandomValues(array);
    let out = '';
    for (let i = 0; i < length; i++) {
      out += charset[array[i] % charset.length];
    }
    setPassword(out);
  }, [length, useUpper, useLower, useNumbers, useSymbols]);

  useEffect(() => {
    generatePassword();
  }, [generatePassword]);

  useEffect(() => {
    const encoder = new TextEncoder();
    const bytes = encoder.encode(hashInput);
    const binString = Array.from(bytes, (b) => String.fromCodePoint(b)).join('');
    const b64 = btoa(binString);
    setBase64Encoded(b64);
    if (!base64DecodeInput) setBase64DecodeInput(b64);

    const algos = ['SHA-1', 'SHA-256', 'SHA-384', 'SHA-512'] as const;
    Promise.all(
      algos.map(async (alg) => {
        const buf = await crypto.subtle.digest(alg, bytes);
        const hex = Array.from(new Uint8Array(buf))
          .map((b) => b.toString(16).padStart(2, '0'))
          .join('');
        return [alg, hex] as const;
      })
    )
      .then((entries) => {
        setHashes(Object.fromEntries(entries));
      })
      .catch(() => setHashes({}));
  }, [hashInput]);

  useEffect(() => {
    if (!base64DecodeInput.trim()) {
      setBase64Decoded({ text: '', error: null });
      return;
    }
    try {
      const text = decodeBase64UrlUtf8(base64DecodeInput.trim());
      setBase64Decoded({ text, error: null });
    } catch {
      setBase64Decoded({ text: '', error: 'سلسلة Base64 غير صالحة' });
    }
  }, [base64DecodeInput]);

  const decodedJwt = useMemo(() => {
    const parts = jwtToken.trim().split('.');
    if (parts.length < 2) {
      return { error: 'رمز JWT يجب أن يتكون من جزئين على الأقل مفصولين بنقطة (.)' };
    }
    try {
      const header = JSON.parse(decodeBase64UrlUtf8(parts[0]));
      const payload = JSON.parse(decodeBase64UrlUtf8(parts[1]));
      const expDate =
        typeof payload.exp === 'number'
          ? new Date(payload.exp * 1000).toISOString()
          : null;
      return { header, payload, expDate, error: null };
    } catch {
      return { error: 'تعذر فك تشفير رأس أو حمولة JWT — تأكد من سلامة الترميز' };
    }
  }, [jwtToken]);

  const poolSize =
    (useUpper ? 26 : 0) +
    (useLower ? 26 : 0) +
    (useNumbers ? 10 : 0) +
    (useSymbols ? 18 : 0) || 36;
  const entropyBits = Math.round(length * Math.log2(poolSize));

  const copyPassword = async () => {
    await navigator.clipboard?.writeText(password);
    setCopiedPwd(true);
    setTimeout(() => setCopiedPwd(false), 1600);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-1.5 p-1 rounded-xl bg-[#F1F5F9] w-fit">
        {[
          { id: 'password', label: 'مولد كلمات المرور' },
          { id: 'hashes', label: 'بصمات SHA و Base64' },
          { id: 'jwt', label: 'مفكك رموز JWT' },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id as 'password' | 'hashes' | 'jwt')}
            className={`px-3.5 py-2 rounded-lg text-xs font-medium transition-colors ${
              activeTab === tab.id
                ? 'bg-white text-[#0F172A] shadow-sm font-semibold'
                : 'text-[#475569] hover:text-[#0F172A]'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {activeTab === 'password' && (
        <div className="p-6 rounded-2xl border border-[#E4E7EC] bg-[#F8FAFC] space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="font-display text-base font-bold text-[#0F172A]">
                توليد مفتاح عشوائي عبر Web Crypto
              </h3>
              <p className="text-xs text-[#64748B] mt-0.5">
                مستوى الإنتروبيا:{' '}
                <span className="font-mono font-semibold text-[#16A34A] ltr-num">
                  {entropyBits} bits
                </span>{' '}
                · {entropyBits >= 80 ? 'قوي جداً' : entropyBits >= 60 ? 'قوي' : 'متوسط'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onSaveResult(`كلمة مرور (${entropyBits} bits)`, password)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#CBD5E1] bg-white text-xs font-semibold text-[#0F172A]"
            >
              <BookmarkPlus className="w-3.5 h-3.5" />
              <span>حفظ في السجل</span>
            </button>
          </div>

          <div className="bg-[#0B0F19] text-white p-4 rounded-xl flex items-center justify-between gap-3">
            <code dir="ltr" className="font-mono text-sm sm:text-lg break-all select-all">
              {password}
            </code>
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={generatePassword}
                aria-label="توليد جديد"
                className="p-2.5 rounded-lg bg-white/10 hover:bg-white/20 text-white"
              >
                <RefreshCw className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={copyPassword}
                aria-label="نسخ"
                className="p-2.5 rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] text-white"
              >
                {copiedPwd ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex justify-between text-xs font-medium text-[#334155]">
              <span>عدد المحارف</span>
              <span className="font-mono tabular-nums ltr-num">{length} characters</span>
            </div>
            <input
              type="range"
              min={8}
              max={64}
              value={length}
              onChange={(e) => setLength(Number(e.target.value))}
              className="w-full accent-[#2563EB]"
            />
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs text-[#334155]">
            {[
              { label: 'كبيرة (A-Z)', state: useUpper, set: setUseUpper },
              { label: 'صغيرة (a-z)', state: useLower, set: setUseLower },
              { label: 'أرقام (0-9)', state: useNumbers, set: setUseNumbers },
              { label: 'رموز (!@#$)', state: useSymbols, set: setUseSymbols },
            ].map((opt) => (
              <label
                key={opt.label}
                className="flex items-center gap-2 p-3 rounded-xl bg-white border border-[#E2E8F0] cursor-pointer"
              >
                <input
                  type="checkbox"
                  checked={opt.state}
                  onChange={(e) => opt.set(e.target.checked)}
                  className="accent-[#2563EB]"
                />
                <span>{opt.label}</span>
              </label>
            ))}
          </div>
        </div>
      )}

      {activeTab === 'hashes' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-6 space-y-4">
            <div>
              <label className="block text-xs font-semibold text-[#0F172A] mb-1.5">
                النص المراد حساب بصمته أو ترميزه
              </label>
              <textarea
                rows={4}
                value={hashInput}
                onChange={(e) => setHashInput(e.target.value)}
                className="w-full p-3.5 rounded-xl border border-[#CBD5E1] bg-white text-sm focus:outline-none focus:border-[#2563EB]"
              />
            </div>

            <div className="p-4 rounded-xl border border-[#E4E7EC] bg-[#F8FAFC] space-y-3">
              <div className="text-xs font-semibold text-[#0F172A]">فك ترميز Base64 إلى UTF-8</div>
              <input
                type="text"
                dir="ltr"
                value={base64DecodeInput}
                onChange={(e) => setBase64DecodeInput(e.target.value)}
                placeholder="أدخل نص Base64 هنا..."
                className="w-full h-10 px-3 rounded-lg border border-[#CBD5E1] bg-white font-mono text-xs"
              />
              {base64Decoded.error ? (
                <div className="text-xs text-[#DC2626]">{base64Decoded.error}</div>
              ) : (
                <div className="p-3 rounded-lg bg-white border border-[#E2E8F0] text-sm text-[#0F172A]">
                  {base64Decoded.text || '—'}
                </div>
              )}
            </div>
          </div>

          <div className="lg:col-span-6 space-y-3">
            {['SHA-1', 'SHA-256', 'SHA-384', 'SHA-512'].map((alg) => (
              <div key={alg} className="p-3 rounded-xl bg-[#0B0F19] border border-[#1E293B]">
                <div className="flex items-center justify-between text-[11px] text-[#94A3B8] mb-1">
                  <span className="font-mono font-semibold text-[#38BDF8]">{alg}</span>
                  <button
                    type="button"
                    onClick={() => onSaveResult(`${alg} Hash`, hashes[alg] ?? '')}
                    className="hover:text-white"
                  >
                    حفظ
                  </button>
                </div>
                <div dir="ltr" className="font-mono text-xs text-[#E2E8F0] break-all select-all">
                  {hashes[alg] || '...'}
                </div>
              </div>
            ))}

            <div className="p-3 rounded-xl bg-[#F1F5F9] border border-[#E2E8F0]">
              <div className="text-[11px] font-mono font-semibold text-[#475569] mb-1">
                Base64 (UTF-8)
              </div>
              <div dir="ltr" className="font-mono text-xs text-[#0F172A] break-all select-all">
                {base64Encoded}
              </div>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'jwt' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-5 space-y-3">
            <label className="block text-xs font-semibold text-[#0F172A]">
              الصق رمز JWT لفحص الرأس والحمولة
            </label>
            <textarea
              rows={7}
              dir="ltr"
              value={jwtToken}
              onChange={(e) => setJwtToken(e.target.value)}
              className="w-full p-3.5 rounded-xl border border-[#CBD5E1] bg-white font-mono text-xs leading-relaxed focus:outline-none focus:border-[#2563EB]"
            />
            <button
              type="button"
              onClick={() => setJwtToken(SAMPLE_JWT)}
              className="text-xs font-semibold text-[#2563EB] hover:underline"
            >
              تحميل رمز JWT تجريبي
            </button>
          </div>

          <div className="lg:col-span-7 space-y-4">
            {decodedJwt.error ? (
              <div className="p-4 rounded-xl bg-[#FEF2F2] border border-[#FECACA] text-xs text-[#DC2626]">
                {decodedJwt.error}
              </div>
            ) : (
              <>
                <div className="p-4 rounded-xl bg-[#0B0F19] text-[#E2E8F0] space-y-2">
                  <div className="text-xs font-mono text-[#38BDF8]">HEADER</div>
                  <pre dir="ltr" className="font-mono text-xs overflow-x-auto">
                    {JSON.stringify(decodedJwt.header, null, 2)}
                  </pre>
                </div>

                <div className="p-4 rounded-xl bg-[#0B0F19] text-[#E2E8F0] space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-mono text-[#86EFAC]">PAYLOAD</span>
                    {decodedJwt.expDate && (
                      <span className="text-[11px] font-mono text-[#94A3B8] ltr-num">
                        exp: {decodedJwt.expDate}
                      </span>
                    )}
                  </div>
                  <pre dir="ltr" className="font-mono text-xs overflow-x-auto">
                    {JSON.stringify(decodedJwt.payload, null, 2)}
                  </pre>
                </div>

                <button
                  type="button"
                  onClick={() =>
                    onSaveResult(
                      'JWT Payload',
                      JSON.stringify(decodedJwt.payload, null, 2)
                    )
                  }
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-[#CBD5E1] bg-white text-xs font-semibold text-[#0F172A]"
                >
                  <BookmarkPlus className="w-4 h-4" />
                  <span>حفظ بيانات الحمولة</span>
                </button>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
