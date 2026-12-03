import { useEffect, useMemo, useState } from 'react';
import { Check, Copy, KeyRound, RefreshCw, Save, ShieldAlert, ShieldCheck } from 'lucide-react';

interface PasskeyEntropyLabToolProps {
  onSaveResult: (title: string, content: string) => void;
}

const BASE32_ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';

const DICE_WORDS = [
  'atlas', 'beacon', 'cipher', 'delta', 'ember', 'falcon', 'granite', 'harbor',
  'indigo', 'javelin', 'krypton', 'lantern', 'matrix', 'nebula', 'obsidian', 'prism',
  'quartz', 'radar', 'sentinel', 'titan', 'umbra', 'vector', 'warden', 'zenith',
];

function randomInt(max: number): number {
  const arr = new Uint32Array(1);
  crypto.getRandomValues(arr);
  return arr[0] % max;
}

function generateBase32Secret(len = 20): string {
  let out = '';
  for (let i = 0; i < len; i++) {
    out += BASE32_ALPHABET[randomInt(BASE32_ALPHABET.length)];
  }
  return out;
}

function base32ToBytes(b32: string): Uint8Array {
  const clean = b32.toUpperCase().replace(/[^A-Z2-7]/g, '');
  let bits = 0;
  let value = 0;
  const out: number[] = [];
  for (let i = 0; i < clean.length; i++) {
    const idx = BASE32_ALPHABET.indexOf(clean[i]);
    if (idx === -1) continue;
    value = (value << 5) | idx;
    bits += 5;
    if (bits >= 8) {
      out.push((value >>> (bits - 8)) & 0xff);
      bits -= 8;
    }
  }
  return new Uint8Array(out);
}

async function computeTotpCode(secretBase32: string): Promise<string> {
  const keyBytes = base32ToBytes(secretBase32);
  if (keyBytes.length === 0) return '000000';
  const counter = Math.floor(Date.now() / 1000 / 30);
  const counterBytes = new Uint8Array(8);
  let tmp = counter;
  for (let i = 7; i >= 0; i--) {
    counterBytes[i] = tmp & 0xff;
    tmp = Math.floor(tmp / 256);
  }
  const key = await crypto.subtle.importKey(
    'raw',
    keyBytes as unknown as BufferSource,
    { name: 'HMAC', hash: 'SHA-1' },
    false,
    ['sign']
  );
  const sig = new Uint8Array(await crypto.subtle.sign('HMAC', key, counterBytes));
  const offset = sig[sig.length - 1] & 0x0f;
  const bin =
    ((sig[offset] & 0x7f) << 24) |
    ((sig[offset + 1] & 0xff) << 16) |
    ((sig[offset + 2] & 0xff) << 8) |
    (sig[offset + 3] & 0xff);
  return String(bin % 1000000).padStart(6, '0');
}

function formatDuration(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds > 3.15e16) return 'أكثر من مليار سنة';
  if (seconds < 1) return 'أقل من ثانية';
  if (seconds < 60) return `${Math.round(seconds)} ثانية`;
  if (seconds < 3600) return `${Math.round(seconds / 60)} دقيقة`;
  if (seconds < 86400) return `${Math.round(seconds / 3600)} ساعة`;
  if (seconds < 31536000) return `${Math.round(seconds / 86400)} يوم`;
  const years = seconds / 31536000;
  if (years > 1e9) return 'مليارات السنين';
  if (years > 1e6) return `${Math.round(years / 1e6)} مليون سنة`;
  if (years > 1e3) return `${Math.round(years / 1e3)} ألف سنة`;
  return `${Math.round(years)} سنة`;
}

export function PasskeyEntropyLabTool({ onSaveResult }: PasskeyEntropyLabToolProps) {
  const [tab, setTab] = useState<'entropy' | 'totp'>('entropy');
  const [password, setPassword] = useState('M@dara#Zero2026!Vault');
  const [totpSecret, setTotpSecret] = useState(() => generateBase32Secret(20));
  const [totpAccount, setTotpAccount] = useState('security@madara.com');
  const [totpCode, setTotpCode] = useState('------');
  const [secondsLeft, setSecondsLeft] = useState(30);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const [recoveryBundle, setRecoveryBundle] = useState<string[]>([]);
  const [apiKeySample, setApiKeySample] = useState('');
  const [dicePhrase, setDicePhrase] = useState('');

  const regenerateTokens = () => {
    const codes: string[] = [];
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    for (let i = 0; i < 8; i++) {
      let part1 = '';
      let part2 = '';
      for (let j = 0; j < 4; j++) {
        part1 += chars[randomInt(chars.length)];
        part2 += chars[randomInt(chars.length)];
      }
      codes.push(`${part1}-${part2}`);
    }
    setRecoveryBundle(codes);

    const rawBytes = new Uint8Array(24);
    crypto.getRandomValues(rawBytes);
    const hex = Array.from(rawBytes)
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
    setApiKeySample(`mdr_live_${hex}`);

    const words: string[] = [];
    for (let w = 0; w < 6; w++) words.push(DICE_WORDS[randomInt(DICE_WORDS.length)]);
    setDicePhrase(words.join('-'));
  };

  useEffect(() => {
    regenerateTokens();
  }, []);

  useEffect(() => {
    let active = true;
    const refresh = () => {
      const sec = 30 - (Math.floor(Date.now() / 1000) % 30);
      setSecondsLeft(sec);
      computeTotpCode(totpSecret).then((code) => {
        if (active) setTotpCode(code);
      });
    };
    refresh();
    const timer = setInterval(refresh, 1000);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, [totpSecret]);

  const analysis = useMemo(() => {
    const len = password.length;
    const hasLower = /[a-z]/.test(password);
    const hasUpper = /[A-Z]/.test(password);
    const hasDigits = /\d/.test(password);
    const hasSymbols = /[^a-zA-Z0-9\s]/.test(password);
    const hasUnicode = [...password].some((c) => c.charCodeAt(0) > 127);

    let pool = 0;
    if (hasLower) pool += 26;
    if (hasUpper) pool += 26;
    if (hasDigits) pool += 10;
    if (hasSymbols) pool += 32;
    if (hasUnicode) pool += 64;
    pool = Math.max(pool, 1);

    const warnings: string[] = [];
    if (len < 12) warnings.push('الطول أقل من 12 خانة — يوصى بـ 14 خانة فأكثر.');
    if (/qwerty|asdf|zxcv|1234|admin|password|madara/i.test(password)) {
      warnings.push('تحتوي على أنماط لوحة مفاتيح أو كلمات قاموس سهلة التخمين.');
    }
    if (/(.)\1{2,}/.test(password)) {
      warnings.push('تكرار الحرف نفسه 3 مرات متتالية يقلل الإنتروبيا الفعلية.');
    }
    if (/(19|20)\d{2}/.test(password)) {
      warnings.push('استخدام سنة ميلادية (مثل 2026) يسهل كسرها في قوائم التخمين.');
    }

    const rawBits = len > 0 ? len * Math.log2(pool) : 0;
    const effectiveBits = Math.max(0, rawBits - warnings.length * 14);
    const combinations = Math.pow(2, Math.min(effectiveBits, 120));

    const tiers = [
      { label: 'هجوم عبر الإنترنت (10 محاولات/ث)', speed: 10 },
      { label: 'خادم Bcrypt بطيء (10,000/ث)', speed: 10000 },
      { label: 'منصة GPU متطورة (100 مليار/ث)', speed: 1e11 },
      { label: 'عنقود حوسبة ضخم (10 تريليون/ث)', speed: 1e13 },
    ].map((t) => ({
      ...t,
      time: formatDuration(combinations / 2 / t.speed),
    }));

    const grade =
      effectiveBits >= 80
        ? { label: 'قوة ممتازة (مقاومة للكسر)', color: 'text-[#15803D]' }
        : effectiveBits >= 55
          ? { label: 'قوة جيدة', color: 'text-[#2563EB]' }
          : effectiveBits >= 35
            ? { label: 'متوسطة — تحتاج تقوية', color: 'text-[#B45309]' }
            : { label: 'ضعيفة جداً — سهلة الاختراق', color: 'text-[#DC2626]' };

    return { len, pool, effectiveBits, warnings, tiers, grade };
  }, [password]);

  const copyText = async (id: string, text: string) => {
    await navigator.clipboard?.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1400);
  };

  const otpUri = `otpauth://totp/MADARA:${encodeURIComponent(totpAccount)}?secret=${totpSecret}&issuer=MADARA.com`;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1 p-1 bg-[#F1F5F9] rounded-xl">
          <button
            type="button"
            onClick={() => setTab('entropy')}
            className={`px-4 py-2 rounded-lg text-xs font-semibold transition-colors ${
              tab === 'entropy' ? 'bg-white text-[#0F172A] shadow-sm' : 'text-[#475569]'
            }`}
          >
            محلل الإنتروبيا وزمن الكسر
          </button>
          <button
            type="button"
            onClick={() => setTab('totp')}
            className={`px-4 py-2 rounded-lg text-xs font-semibold transition-colors ${
              tab === 'totp' ? 'bg-white text-[#0F172A] shadow-sm' : 'text-[#475569]'
            }`}
          >
            مولد TOTP 2FA ومفاتيح API والاسترداد
          </button>
        </div>

        <button
          type="button"
          onClick={() =>
            onSaveResult(
              tab === 'entropy'
                ? `فحص قوة كلمة المرور (${Math.round(analysis.effectiveBits)} bits)`
                : 'حزمة مفاتيح الأمان ورموز الاسترداد',
              tab === 'entropy'
                ? `Bits: ${analysis.effectiveBits.toFixed(1)}\n${analysis.tiers
                    .map((t) => `${t.label}: ${t.time}`)
                    .join('\n')}`
                : `API Key: ${apiKeySample}\nDiceware: ${dicePhrase}\nTOTP URI: ${otpUri}\nRecovery:\n${recoveryBundle.join('\n')}`
            )
          }
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#0F172A] text-white text-xs font-medium"
        >
          <Save className="w-3.5 h-3.5" />
          <span>حفظ في السجل</span>
        </button>
      </div>

      {tab === 'entropy' ? (
        <div className="space-y-5">
          <div>
            <label className="block text-xs font-semibold text-[#334155] mb-1">
              كلمة المرور أو العبارة المراد قياس متانتها (تُفحص محلياً بالكامل):
            </label>
            <input
              type="text"
              dir="ltr"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full h-11 px-4 rounded-xl border border-[#E2E8F0] bg-[#0B0F19] text-white font-mono text-sm"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="p-4 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC]">
              <div className="text-xs text-[#64748B]">الإنتروبيا الفعلية</div>
              <div className="mt-1 font-mono text-2xl font-bold text-[#0F172A] tabular-nums ltr-num">
                {analysis.effectiveBits.toFixed(1)} bits
              </div>
              <div className={`text-xs font-semibold mt-1 ${analysis.grade.color}`}>
                {analysis.grade.label}
              </div>
            </div>
            <div className="p-4 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC]">
              <div className="text-xs text-[#64748B]">طول الكلمة</div>
              <div className="mt-1 font-mono text-2xl font-bold text-[#0F172A] tabular-nums ltr-num">
                {analysis.len} خانة
              </div>
            </div>
            <div className="p-4 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC]">
              <div className="text-xs text-[#64748B]">حجم فضاء الرموز (Pool)</div>
              <div className="mt-1 font-mono text-2xl font-bold text-[#2563EB] tabular-nums ltr-num">
                {analysis.pool} رمز
              </div>
            </div>
          </div>

          {analysis.warnings.length > 0 ? (
            <div className="p-4 rounded-xl border border-[#FDE68A] bg-[#FFFBEB] space-y-1.5">
              {analysis.warnings.map((w) => (
                <div key={w} className="flex items-center gap-2 text-xs text-[#92400E]">
                  <ShieldAlert className="w-4 h-4 shrink-0" />
                  <span>{w}</span>
                </div>
              ))}
            </div>
          ) : (
            <div className="p-4 rounded-xl border border-[#BBF7D0] bg-[#F0FDF4] flex items-center gap-2 text-xs text-[#166534]">
              <ShieldCheck className="w-4 h-4 shrink-0" />
              <span>لا توجد أنماط لوحة مفاتيح أو تكرارات أو تواريخ مكشوفة.</span>
            </div>
          )}

          <div className="border border-[#E2E8F0] rounded-2xl overflow-hidden bg-white">
            <div className="px-4 py-3 bg-[#F8FAFC] border-b border-[#E2E8F0] text-xs font-bold text-[#0F172A]">
              الزمن التقديري لكسر كلمة المرور بالقوة الغاشمة (Brute-Force)
            </div>
            <div className="divide-y divide-[#E2E8F0]">
              {analysis.tiers.map((tier) => (
                <div key={tier.label} className="px-4 py-3 flex items-center justify-between gap-4 text-xs">
                  <span className="text-[#334155] font-medium">{tier.label}</span>
                  <span className="font-mono font-bold text-[#0F172A] tabular-nums">
                    {tier.time}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      ) : (
        <div className="space-y-5">
          {/* Live RFC 6238 TOTP Generator */}
          <div className="bg-[#0B0F19] text-white rounded-2xl p-6 border border-[#1E293B] space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <div className="text-xs text-[#60A5FA] font-semibold">
                  مختبر التحقق الثنائي (RFC 6238 TOTP)
                </div>
                <div className="font-mono text-3xl sm:text-4xl font-bold tracking-[0.25em] mt-2 tabular-nums ltr-num">
                  {totpCode}
                </div>
                <div className="text-xs text-[#94A3B8] mt-1 tabular-nums">
                  يتجدد الرمز تلقائياً خلال {secondsLeft} ثانية
                </div>
              </div>

              <button
                type="button"
                onClick={() => setTotpSecret(generateBase32Secret(20))}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] text-xs font-semibold"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>مفتاح TOTP جديد</span>
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-3 border-t border-white/10">
              <div>
                <label className="block text-[11px] text-[#94A3B8] mb-1">اسم الحساب</label>
                <input
                  type="text"
                  dir="ltr"
                  value={totpAccount}
                  onChange={(e) => setTotpAccount(e.target.value)}
                  className="w-full h-9 px-3 rounded-lg bg-white/10 border border-white/15 font-mono text-xs text-white"
                />
              </div>
              <div>
                <label className="block text-[11px] text-[#94A3B8] mb-1">المفتاح السري Base32</label>
                <input
                  type="text"
                  dir="ltr"
                  value={totpSecret}
                  onChange={(e) => setTotpSecret(e.target.value.toUpperCase())}
                  className="w-full h-9 px-3 rounded-lg bg-white/10 border border-white/15 font-mono text-xs text-white"
                />
              </div>
            </div>
            <div dir="ltr" className="text-[11px] font-mono text-[#93C5FD] break-all">
              {otpUri}
            </div>
          </div>

          {/* API Key, Diceware & Recovery Codes */}
          <div className="flex justify-end">
            <button
              type="button"
              onClick={regenerateTokens}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-[#E2E8F0] bg-white hover:bg-[#F8FAFC] text-xs font-semibold text-[#0F172A]"
            >
              <KeyRound className="w-3.5 h-3.5 text-[#2563EB]" />
              <span>توليد حزمة مفاتيح جديدة</span>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="p-4 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] space-y-3">
              <div className="flex items-center justify-between text-xs font-bold text-[#0F172A]">
                <span>مفتاح API عشوائي (192-bit CSPRNG)</span>
                <button
                  type="button"
                  onClick={() => copyText('api-k', apiKeySample)}
                  className="text-[#2563EB]"
                >
                  {copiedId === 'api-k' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                </button>
              </div>
              <div dir="ltr" className="p-2.5 rounded-lg bg-white border border-[#E2E8F0] font-mono text-xs break-all">
                {apiKeySample}
              </div>

              <div className="flex items-center justify-between text-xs font-bold text-[#0F172A] pt-2">
                <span>عبارة مرور Diceware (6 كلمات)</span>
                <button
                  type="button"
                  onClick={() => copyText('dice', dicePhrase)}
                  className="text-[#2563EB]"
                >
                  {copiedId === 'dice' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                </button>
              </div>
              <div dir="ltr" className="p-2.5 rounded-lg bg-white border border-[#E2E8F0] font-mono text-xs break-all">
                {dicePhrase}
              </div>
            </div>

            <div className="p-4 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] space-y-2.5">
              <div className="flex items-center justify-between text-xs font-bold text-[#0F172A]">
                <span>رموز الاسترداد الاحتياطية (8 رموز)</span>
                <button
                  type="button"
                  onClick={() => copyText('rec', recoveryBundle.join('\n'))}
                  className="text-[#2563EB]"
                >
                  {copiedId === 'rec' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                </button>
              </div>
              <div dir="ltr" className="grid grid-cols-2 gap-2">
                {recoveryBundle.map((c) => (
                  <div
                    key={c}
                    className="px-2.5 py-1.5 rounded bg-white border border-[#E2E8F0] font-mono text-xs text-center tabular-nums"
                  >
                    {c}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
