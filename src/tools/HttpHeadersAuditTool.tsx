import { useMemo, useState } from 'react';
import { AlertTriangle, Check, Copy, Save, ShieldAlert, ShieldCheck } from 'lucide-react';

interface HttpHeadersAuditToolProps {
  onSaveResult: (title: string, content: string) => void;
}

interface HeaderCheck {
  header: string;
  title: string;
  present: boolean;
  status: 'safe' | 'warn' | 'critical';
  value: string;
  finding: string;
  recommendation: string;
}

const PRESETS: Record<string, { label: string; raw: string }> = {
  vulnerable: {
    label: 'خادم Nginx غير محصّن',
    raw: `HTTP/1.1 200 OK
Server: nginx/1.18.0 (Ubuntu)
X-Powered-By: Express
Content-Type: text/html; charset=utf-8
Access-Control-Allow-Origin: *
Set-Cookie: session_id=abc123xyz; Path=/`,
  },
  moderate: {
    label: 'تطبيق متوسط الحماية',
    raw: `HTTP/2 200
Strict-Transport-Security: max-age=86400
X-Frame-Options: SAMEORIGIN
X-Content-Type-Options: nosniff
Content-Security-Policy: default-src 'self' 'unsafe-inline' *
Referrer-Policy: unsafe-url`,
  },
  hardened: {
    label: 'بوابة بنكية محصّنة',
    raw: `HTTP/2 200
Strict-Transport-Security: max-age=63072000; includeSubDomains; preload
Content-Security-Policy: default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self' data:; connect-src 'self'; frame-ancestors 'none'; base-uri 'self'; upgrade-insecure-requests
X-Frame-Options: DENY
X-Content-Type-Options: nosniff
Referrer-Policy: strict-origin-when-cross-origin
Permissions-Policy: camera=(), microphone=(), geolocation=(), payment=()
Cross-Origin-Opener-Policy: same-origin
Set-Cookie: __Host-sid=98f7a6c; Secure; HttpOnly; SameSite=Strict; Path=/`,
  },
};

export function HttpHeadersAuditTool({ onSaveResult }: HttpHeadersAuditToolProps) {
  const [tab, setTab] = useState<'audit' | 'csp'>('audit');
  const [rawHeaders, setRawHeaders] = useState(PRESETS.vulnerable.raw);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // CSP Builder State
  const [defaultSrc, setDefaultSrc] = useState("'self'");
  const [scriptSrc, setScriptSrc] = useState("'self'");
  const [styleSrc, setStyleSrc] = useState("'self'");
  const [imgSrc, setImgSrc] = useState("'self' data: https:");
  const [connectSrc, setConnectSrc] = useState("'self'");
  const [frameAncestors, setFrameAncestors] = useState("'none'");
  const [upgradeInsecure, setUpgradeInsecure] = useState(true);
  const [blockMixed, setBlockMixed] = useState(true);
  const [configFormat, setConfigFormat] = useState<'raw' | 'nginx' | 'apache' | 'express'>('nginx');

  const parsedMap = useMemo(() => {
    const map = new Map<string, string[]>();
    for (const line of rawHeaders.split(/\r?\n/)) {
      const idx = line.indexOf(':');
      if (idx <= 0) continue;
      const key = line.slice(0, idx).trim().toLowerCase();
      const val = line.slice(idx + 1).trim();
      const existing = map.get(key) ?? [];
      existing.push(val);
      map.set(key, existing);
    }
    return map;
  }, [rawHeaders]);

  const auditChecks = useMemo<HeaderCheck[]>(() => {
    const getOne = (k: string) => (parsedMap.get(k) ?? [])[0] ?? '';

    const hsts = getOne('strict-transport-security');
    const hstsMaxAge = Number(hsts.match(/max-age=(\d+)/i)?.[1] ?? '0');
    const hstsCheck: HeaderCheck = {
      header: 'Strict-Transport-Security',
      title: 'إلزام HTTPS ومنع خفض التشفير (HSTS)',
      present: Boolean(hsts),
      status: !hsts ? 'critical' : hstsMaxAge >= 31536000 ? 'safe' : 'warn',
      value: hsts || 'غير موجود',
      finding: !hsts
        ? 'الموقع عرضة لهجمات SSL Stripping عند أول اتصال HTTP.'
        : hstsMaxAge >= 31536000
          ? 'مدة HSTS قوية (سنة فأكثر).'
          : 'مدة max-age أقل من سنة (يوصى بـ 31536000 أو أكثر).',
      recommendation: 'Strict-Transport-Security: max-age=63072000; includeSubDomains; preload',
    };

    const csp = getOne('content-security-policy');
    const hasUnsafe = /'unsafe-inline'|'unsafe-eval'|\s\*(?:;|$)/.test(csp);
    const cspCheck: HeaderCheck = {
      header: 'Content-Security-Policy',
      title: 'سياسة أمان المحتوى ومنع XSS',
      present: Boolean(csp),
      status: !csp ? 'critical' : hasUnsafe ? 'warn' : 'safe',
      value: csp || 'غير موجود',
      finding: !csp
        ? 'غياب CSP يزيد خطورة تنفيذ سكربتات XSS وحقن الأكواد الخارجية.'
        : hasUnsafe
          ? 'السياسة تحتوي على قواعد متساهلة مثل unsafe-inline أو wildcard *.'
          : 'سياسة CSP مضبوطة وتحد مصادر التنفيذ.',
      recommendation:
        "Content-Security-Policy: default-src 'self'; script-src 'self'; object-src 'none'; frame-ancestors 'none'",
    };

    const xfo = getOne('x-frame-options');
    const xfoCheck: HeaderCheck = {
      header: 'X-Frame-Options',
      title: 'الحماية من اختطاف النقرات (Clickjacking)',
      present: Boolean(xfo),
      status: !xfo ? 'critical' : /^(deny|sameorigin)$/i.test(xfo) ? 'safe' : 'warn',
      value: xfo || 'غير موجود',
      finding: !xfo
        ? 'يمكن تضمين صفحات الموقع داخل iframe خبيث لخداع المستخدمين.'
        : 'تم تفعيل الحماية ضد التضمين غير المصرح به.',
      recommendation: 'X-Frame-Options: DENY',
    };

    const xcto = getOne('x-content-type-options');
    const xctoCheck: HeaderCheck = {
      header: 'X-Content-Type-Options',
      title: 'منع تخمين نوع الملفات (MIME Sniffing)',
      present: Boolean(xcto),
      status: xcto.toLowerCase() === 'nosniff' ? 'safe' : 'warn',
      value: xcto || 'غير موجود',
      finding:
        xcto.toLowerCase() === 'nosniff'
          ? 'المتصفح ملتزم بنوع المحتوى المصرّح به.'
          : 'غياب nosniff قد يسمح بتنفيذ ملفات مرفوعة كسكربتات.',
      recommendation: 'X-Content-Type-Options: nosniff',
    };

    const refPol = getOne('referrer-policy');
    const refUnsafe = /unsafe-url/i.test(refPol);
    const refCheck: HeaderCheck = {
      header: 'Referrer-Policy',
      title: 'حماية تسريب الروابط المرجعية',
      present: Boolean(refPol),
      status: !refPol || refUnsafe ? 'warn' : 'safe',
      value: refPol || 'غير موجود',
      finding: refUnsafe
        ? 'الإعداد unsafe-url يسرب المسارات والرموز الحساسة في الرابط للمواقع الخارجية.'
        : refPol
          ? 'تُشارك بيانات الإحالة بأمان محدود.'
          : 'يفضّل تحديد strict-origin-when-cross-origin لتقليل التسريب.',
      recommendation: 'Referrer-Policy: strict-origin-when-cross-origin',
    };

    const permPol = getOne('permissions-policy');
    const permCheck: HeaderCheck = {
      header: 'Permissions-Policy',
      title: 'تقييد أذونات المتصفح الحساسة',
      present: Boolean(permPol),
      status: permPol ? 'safe' : 'warn',
      value: permPol || 'غير موجود',
      finding: permPol
        ? 'تم تقييد الوصول إلى الكاميرا والميكروفون والموقع.'
        : 'لم يتم تقييد واجهات الأجهزة الحساسة في المتصفح.',
      recommendation: 'Permissions-Policy: camera=(), microphone=(), geolocation=(), payment=()',
    };

    const coop = getOne('cross-origin-opener-policy');
    const coopCheck: HeaderCheck = {
      header: 'Cross-Origin-Opener-Policy',
      title: 'عزل النوافذ والعمليات (COOP)',
      present: Boolean(coop),
      status: coop ? 'safe' : 'warn',
      value: coop || 'غير موجود',
      finding: coop
        ? 'تم عزل سياق التصفح عن النوافذ الخارجية.'
        : 'غيابه يضعف العزل ضد هجمات القنوات الجانبية Spectre.',
      recommendation: 'Cross-Origin-Opener-Policy: same-origin',
    };

    const cookies = parsedMap.get('set-cookie') ?? [];
    const cookieWeak =
      cookies.length > 0 &&
      cookies.some(
        (c) => !/httponly/i.test(c) || !/secure/i.test(c) || !/samesite=/i.test(c)
      );
    const cookieCheck: HeaderCheck = {
      header: 'Set-Cookie Security',
      title: 'تحصين ملفات تعريف الارتباط للجلسات',
      present: cookies.length > 0,
      status: cookies.length === 0 ? 'safe' : cookieWeak ? 'critical' : 'safe',
      value: cookies.join(' | ') || 'لا توجد كوكيز في الترويسة',
      finding:
        cookies.length === 0
          ? 'لا توجد ترويسات Set-Cookie في العينة.'
          : cookieWeak
            ? 'أحد ملفات الارتباط يفتقد إلى HttpOnly أو Secure أو SameSite، مما يسهل سرقة الجلسة.'
            : 'جميع ملفات الارتباط مؤمنة بـ Secure و HttpOnly و SameSite.',
      recommendation: 'Set-Cookie: __Host-session=...; Secure; HttpOnly; SameSite=Strict; Path=/',
    };

    const serverLeak = [getOne('server'), getOne('x-powered-by')].filter(Boolean);
    const corsWild = getOne('access-control-allow-origin') === '*';
    const leakCheck: HeaderCheck = {
      header: 'Information & CORS Exposure',
      title: 'منع كشف إصدار الخادم و CORS المفتوح',
      present: serverLeak.length > 0 || corsWild,
      status: serverLeak.length > 0 || corsWild ? 'warn' : 'safe',
      value:
        [...serverLeak, corsWild ? 'Access-Control-Allow-Origin: *' : '']
          .filter(Boolean)
          .join(' · ') || 'لا يوجد تسريب ظاهر',
      finding:
        serverLeak.length > 0 || corsWild
          ? 'تم رصد ترويسات تكشف إصدار البرمجية أو CORS مفتوح لجميع النطاقات (*).'
          : 'لا توجد بصمات إصدار مكشوفة أو CORS مفتوح.',
      recommendation: 'server_tokens off; / إزالة X-Powered-By وتحديد النطاقات المسموحة في CORS',
    };

    return [
      hstsCheck,
      cspCheck,
      xfoCheck,
      xctoCheck,
      refCheck,
      permCheck,
      coopCheck,
      cookieCheck,
      leakCheck,
    ];
  }, [parsedMap]);

  const summary = useMemo(() => {
    const safe = auditChecks.filter((c) => c.status === 'safe').length;
    const warn = auditChecks.filter((c) => c.status === 'warn').length;
    const critical = auditChecks.filter((c) => c.status === 'critical').length;
    return { safe, warn, critical, total: auditChecks.length };
  }, [auditChecks]);

  const generatedCsp = useMemo(() => {
    const parts = [
      `default-src ${defaultSrc}`,
      `script-src ${scriptSrc}`,
      `style-src ${styleSrc}`,
      `img-src ${imgSrc}`,
      `connect-src ${connectSrc}`,
      `frame-ancestors ${frameAncestors}`,
      `object-src 'none'`,
      `base-uri 'self'`,
    ];
    if (upgradeInsecure) parts.push('upgrade-insecure-requests');
    if (blockMixed) parts.push('block-all-mixed-content');
    return parts.join('; ');
  }, [
    defaultSrc,
    scriptSrc,
    styleSrc,
    imgSrc,
    connectSrc,
    frameAncestors,
    upgradeInsecure,
    blockMixed,
  ]);

  const cspWarnings = useMemo(() => {
    const list: string[] = [];
    if (generatedCsp.includes("'unsafe-inline'")) {
      list.push("استخدام 'unsafe-inline' يضعف الحماية من XSS؛ يفضل استبداله بـ nonce أو hash.");
    }
    if (generatedCsp.includes("'unsafe-eval'")) {
      list.push("استخدام 'unsafe-eval' يسمح بتنفيذ نصوص برمجية ديناميكية عبر eval().");
    }
    if (/(?:^|\s)\*(?:;|$)/.test(generatedCsp)) {
      list.push('استخدام النجمة (*) يسمح بالتحميل من أي نطاق على الإنترنت.');
    }
    return list;
  }, [generatedCsp]);

  const formattedConfig = useMemo(() => {
    if (configFormat === 'raw') {
      return `Content-Security-Policy: ${generatedCsp}`;
    }
    if (configFormat === 'nginx') {
      return `add_header Content-Security-Policy "${generatedCsp}" always;\nadd_header Strict-Transport-Security "max-age=63072000; includeSubDomains; preload" always;\nadd_header X-Content-Type-Options "nosniff" always;\nadd_header X-Frame-Options "DENY" always;\nadd_header Referrer-Policy "strict-origin-when-cross-origin" always;`;
    }
    if (configFormat === 'apache') {
      return `Header always set Content-Security-Policy "${generatedCsp}"\nHeader always set Strict-Transport-Security "max-age=63072000; includeSubDomains; preload"\nHeader always set X-Content-Type-Options "nosniff"\nHeader always set X-Frame-Options "DENY"`;
    }
    return `app.use((req, res, next) => {\n  res.setHeader("Content-Security-Policy", "${generatedCsp}");\n  res.setHeader("Strict-Transport-Security", "max-age=63072000; includeSubDomains; preload");\n  res.setHeader("X-Content-Type-Options", "nosniff");\n  res.setHeader("X-Frame-Options", "DENY");\n  next();\n});`;
  }, [configFormat, generatedCsp]);

  const copyText = async (id: string, text: string) => {
    await navigator.clipboard?.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1500);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1 p-1 bg-[#F1F5F9] rounded-xl">
          <button
            type="button"
            onClick={() => setTab('audit')}
            className={`px-4 py-2 rounded-lg text-xs font-semibold transition-colors ${
              tab === 'audit' ? 'bg-white text-[#0F172A] shadow-sm' : 'text-[#475569]'
            }`}
          >
            مدقق ترويسات HTTP الأمنية
          </button>
          <button
            type="button"
            onClick={() => setTab('csp')}
            className={`px-4 py-2 rounded-lg text-xs font-semibold transition-colors ${
              tab === 'csp' ? 'bg-white text-[#0F172A] shadow-sm' : 'text-[#475569]'
            }`}
          >
            باني سياسة CSP وتوليد الإعدادات
          </button>
        </div>

        <button
          type="button"
          onClick={() =>
            onSaveResult(
              tab === 'audit'
                ? `تقرير فحص ترويسات HTTP (${summary.safe}/${summary.total})`
                : 'إعدادات سياسة CSP المخصصة',
              tab === 'audit'
                ? auditChecks
                    .map((c) => `[${c.status.toUpperCase()}] ${c.header}: ${c.finding}`)
                    .join('\n')
                : formattedConfig
            )
          }
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#0F172A] hover:bg-[#2563EB] text-white text-xs font-medium transition-colors"
        >
          <Save className="w-3.5 h-3.5" />
          <span>حفظ التقرير في السجل</span>
        </button>
      </div>

      {tab === 'audit' ? (
        <div className="space-y-5">
          {/* Presets & Input */}
          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="text-xs font-semibold text-[#334155]">
                الصق ترويسات الاستجابة (curl -I أو تبويب Network):
              </label>
              <div className="flex flex-wrap items-center gap-2">
                {Object.entries(PRESETS).map(([key, item]) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setRawHeaders(item.raw)}
                    className="px-2.5 py-1 rounded-md border border-[#E2E8F0] bg-[#F8FAFC] hover:bg-[#EFF6FF] text-[11px] font-medium text-[#334155]"
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>

            <textarea
              dir="ltr"
              rows={6}
              value={rawHeaders}
              onChange={(e) => setRawHeaders(e.target.value)}
              className="w-full p-4 rounded-xl border border-[#E2E8F0] bg-[#0B0F19] text-[#E2E8F0] font-mono text-xs leading-relaxed focus:outline-none focus:border-[#2563EB]"
            />
          </div>

          {/* Summary Strip */}
          <div className="grid grid-cols-3 gap-3">
            <div className="p-4 rounded-xl border border-[#BBF7D0] bg-[#F0FDF4]">
              <div className="text-xs text-[#166534]">فحوصات سليمة</div>
              <div className="mt-1 font-mono text-2xl font-bold text-[#15803D] tabular-nums ltr-num">
                {summary.safe} / {summary.total}
              </div>
            </div>
            <div className="p-4 rounded-xl border border-[#FDE68A] bg-[#FFFBEB]">
              <div className="text-xs text-[#92400E]">تحذيرات متوسطة</div>
              <div className="mt-1 font-mono text-2xl font-bold text-[#B45309] tabular-nums ltr-num">
                {summary.warn}
              </div>
            </div>
            <div className="p-4 rounded-xl border border-[#FECACA] bg-[#FEF2F2]">
              <div className="text-xs text-[#991B1B]">ثغرات حرجة مفقودة</div>
              <div className="mt-1 font-mono text-2xl font-bold text-[#DC2626] tabular-nums ltr-num">
                {summary.critical}
              </div>
            </div>
          </div>

          {/* Checks Table */}
          <div className="divide-y divide-[#E2E8F0] border border-[#E2E8F0] rounded-2xl overflow-hidden bg-white">
            {auditChecks.map((check) => (
              <div key={check.header} className="p-4 sm:p-5 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    {check.status === 'safe' ? (
                      <ShieldCheck className="w-4 h-4 text-[#16A34A] shrink-0" />
                    ) : check.status === 'warn' ? (
                      <AlertTriangle className="w-4 h-4 text-[#D97706] shrink-0" />
                    ) : (
                      <ShieldAlert className="w-4 h-4 text-[#DC2626] shrink-0" />
                    )}
                    <div>
                      <span className="font-mono text-xs font-bold text-[#0F172A] ltr-num">
                        {check.header}
                      </span>
                      <span className="mx-2 text-[#CBD5E1]">·</span>
                      <span className="text-xs font-semibold text-[#334155]">{check.title}</span>
                    </div>
                  </div>

                  <span
                    className={`text-xs font-semibold ${
                      check.status === 'safe'
                        ? 'text-[#15803D]'
                        : check.status === 'warn'
                          ? 'text-[#B45309]'
                          : 'text-[#DC2626]'
                    }`}
                  >
                    {check.status === 'safe'
                      ? 'آمن'
                      : check.status === 'warn'
                        ? 'يحتاج تحسين'
                        : 'حرج / مفقود'}
                  </span>
                </div>

                <div
                  dir="ltr"
                  className="px-3 py-2 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] font-mono text-[11px] text-[#475569] break-all"
                >
                  {check.value}
                </div>

                <p className="text-xs text-[#475569]">{check.finding}</p>

                {check.status !== 'safe' && (
                  <div className="flex items-center justify-between gap-3 px-3 py-2 rounded-lg bg-[#0F172A] text-[#E2E8F0]">
                    <code dir="ltr" className="font-mono text-[11px] truncate">
                      {check.recommendation}
                    </code>
                    <button
                      type="button"
                      onClick={() => copyText(check.header, check.recommendation)}
                      className="inline-flex items-center gap-1 text-[11px] text-[#93C5FD] hover:text-white shrink-0"
                    >
                      {copiedId === check.header ? (
                        <Check className="w-3.5 h-3.5" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                      <span>{copiedId === check.header ? 'تم النسخ' : 'نسخ الإصلاح'}</span>
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {[
              { label: 'default-src', val: defaultSrc, set: setDefaultSrc },
              { label: 'script-src', val: scriptSrc, set: setScriptSrc },
              { label: 'style-src', val: styleSrc, set: setStyleSrc },
              { label: 'img-src', val: imgSrc, set: setImgSrc },
              { label: 'connect-src', val: connectSrc, set: setConnectSrc },
              { label: 'frame-ancestors', val: frameAncestors, set: setFrameAncestors },
            ].map((field) => (
              <div key={field.label}>
                <label className="block font-mono text-xs font-semibold text-[#334155] mb-1 ltr-num">
                  {field.label}
                </label>
                <input
                  type="text"
                  dir="ltr"
                  value={field.val}
                  onChange={(e) => field.set(e.target.value)}
                  className="w-full h-10 px-3 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] font-mono text-xs"
                />
              </div>
            ))}
          </div>

          <div className="flex flex-wrap gap-6 text-xs text-[#334155]">
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={upgradeInsecure}
                onChange={(e) => setUpgradeInsecure(e.target.checked)}
              />
              <span className="font-mono">upgrade-insecure-requests</span>
            </label>
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={blockMixed}
                onChange={(e) => setBlockMixed(e.target.checked)}
              />
              <span className="font-mono">block-all-mixed-content</span>
            </label>
          </div>

          {cspWarnings.length > 0 && (
            <div className="p-4 rounded-xl border border-[#FDE68A] bg-[#FFFBEB] space-y-1 text-xs text-[#92400E]">
              {cspWarnings.map((w) => (
                <div key={w} className="flex items-center gap-2">
                  <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                  <span>{w}</span>
                </div>
              ))}
            </div>
          )}

          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1 p-1 bg-[#F1F5F9] rounded-lg">
                {(
                  [
                    { id: 'nginx', label: 'Nginx' },
                    { id: 'apache', label: 'Apache' },
                    { id: 'express', label: 'Express.js' },
                    { id: 'raw', label: 'Header فقط' },
                  ] as const
                ).map((fmt) => (
                  <button
                    key={fmt.id}
                    type="button"
                    onClick={() => setConfigFormat(fmt.id)}
                    className={`px-3 py-1.5 rounded-md text-xs font-medium ${
                      configFormat === fmt.id ? 'bg-white text-[#0F172A] shadow-sm' : 'text-[#475569]'
                    }`}
                  >
                    {fmt.label}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={() => copyText('csp-config', formattedConfig)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#E2E8F0] text-xs font-medium hover:bg-[#F8FAFC]"
              >
                {copiedId === 'csp-config' ? <Check className="w-3.5 h-3.5 text-[#16A34A]" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedId === 'csp-config' ? 'تم النسخ' : 'نسخ الإعدادات'}</span>
              </button>
            </div>

            <pre
              dir="ltr"
              className="p-4 rounded-xl bg-[#0B0F19] text-[#E2E8F0] font-mono text-xs leading-relaxed overflow-x-auto"
            >
              <code>{formattedConfig}</code>
            </pre>
          </div>
        </div>
      )}
    </div>
  );
}
