import { useMemo, useState } from 'react';
import { AlertTriangle, Check, Copy, Link2, Save, ShieldAlert, ShieldCheck } from 'lucide-react';

interface PhishingUrlInspectorToolProps {
  onSaveResult: (title: string, content: string) => void;
}

const URL_PRESETS = [
  {
    label: 'انتحال IDN متشابه الحروف',
    url: 'https://аpple-security.xn--p1ai/verify?next=https://evil-drop.xyz/steal&utm_source=sms',
  },
  {
    label: 'خدعة @ وتوجيه مخفي',
    url: 'http://login.bank-official.com@185.220.101.44:8443/auth/portal?redirect=http://malicious.zip',
  },
  {
    label: 'رابط تتبع تسويقي طويل',
    url: 'https://store.example.com/checkout/item?id=482&utm_source=mail&fbclid=IwAR382910&gclid=Cj0KC',
  },
  {
    label: 'رابط آمن نظيف',
    url: 'https://docs.madara.com/security/headers',
  },
];

const TRACKING_KEYS = new Set([
  'utm_source',
  'utm_medium',
  'utm_campaign',
  'utm_term',
  'utm_content',
  'fbclid',
  'gclid',
  'mc_cid',
  'mc_eid',
  'igshid',
]);

const REDIRECT_KEYS = new Set(['redirect', 'redirect_uri', 'url', 'next', 'return', 'dest', 'target', 'to']);

const RISKY_TLDS = new Set(['zip', 'mov', 'tk', 'ml', 'ga', 'cf', 'gq', 'top', 'xyz', 'click', 'rest']);

const SHORTENERS = new Set(['bit.ly', 'tinyurl.com', 't.co', 'goo.gl', 'is.gd', 'cutt.ly', 'rb.gy', 'shorturl.at']);

export function PhishingUrlInspectorTool({ onSaveResult }: PhishingUrlInspectorToolProps) {
  const [rawUrl, setRawUrl] = useState(URL_PRESETS[0].url);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const analysis = useMemo(() => {
    const trimmed = rawUrl.trim();
    if (!trimmed) return { valid: false as const, error: 'أدخل رابطاً لتحليله.' };

    let parsed: URL;
    try {
      parsed = new URL(trimmed);
    } catch {
      return { valid: false as const, error: 'صيغة الرابط غير صالحة. تأكد من تضمين البروتوكول مثل https://' };
    }

    const findings: { level: 'critical' | 'warn' | 'safe'; title: string; detail: string }[] = [];

    if (parsed.protocol === 'http:') {
      findings.push({
        level: 'critical',
        title: 'بروتوكول غير مشفر HTTP',
        detail: 'يسمح باعتراض البيانات وتعديل محتوى الصفحة عبر الشبكة.',
      });
    } else if (parsed.protocol === 'javascript:' || parsed.protocol === 'data:') {
      findings.push({
        level: 'critical',
        title: `بروتوكول تنفيذ خطير (${parsed.protocol})`,
        detail: 'يُستخدم في هجمات XSS وتنفيذ أكواد مباشرة داخل المتصفح.',
      });
    } else {
      findings.push({
        level: 'safe',
        title: 'بروتوكول اتصال مشفر HTTPS',
        detail: 'ينقل البيانات عبر طبقة TLS المشفرة.',
      });
    }

    if (parsed.username || parsed.password || trimmed.includes('@')) {
      findings.push({
        level: 'critical',
        title: 'اكتشاف حيلة @ للتمويه في النطاق',
        detail: `المتصفح يتجاهل الجزء قبل @ ويتجه فعلياً إلى المضيف: ${parsed.hostname}`,
      });
    }

    const host = parsed.hostname.toLowerCase();
    const isIpv4 = /^(\d{1,3}\.){3}\d{1,3}$/.test(host);
    if (isIpv4) {
      findings.push({
        level: 'critical',
        title: 'استخدام عنوان IP مباشر بدلاً من اسم نطاق',
        detail: 'الروابط المباشرة لعناوين IP شائعة في صفحات التصيد وخوادم التحكم الخبيثة.',
      });
    }

    const hasPunycode = host.includes('xn--');
    const nonAsciiChars = [...trimmed].filter((ch) => ch.charCodeAt(0) > 127);
    if (hasPunycode || nonAsciiChars.length > 0) {
      findings.push({
        level: 'critical',
        title: 'احتمال هجوم تشابه الحروف (IDN Homograph)',
        detail: `تم رصد ترميز Punycode أو أحرف غير لاتينية قد تُستخدم لتزوير أسماء شركات معروفة (${host}).`,
      });
    }

    const labels = host.split('.').filter(Boolean);
    const tld = labels[labels.length - 1] ?? '';
    if (RISKY_TLDS.has(tld)) {
      findings.push({
        level: 'warn',
        title: `امتداد نطاق عالي الخطورة (.${tld})`,
        detail: 'هذا الامتداد يُستخدم بكثافة في حملات التصيد والروابط المضللة.',
      });
    }

    if (labels.length >= 4 && !isIpv4) {
      findings.push({
        level: 'warn',
        title: `تعدد مفرط في النطاقات الفرعية (${labels.length - 2} مستوى)`,
        detail: 'يستخدم المهاجمون نطاقات فرعية طويلة لإخفاء النطاق الحقيقي.',
      });
    }

    if (SHORTENERS.has(host)) {
      findings.push({
        level: 'warn',
        title: 'خدمة اختصار روابط تخفي الوجهة النهائية',
        detail: 'تحقق من الوجهة الحقيقية للرابط في بيئة معزولة قبل فتحه.',
      });
    }

    if (parsed.port && !['80', '443'].includes(parsed.port)) {
      findings.push({
        level: 'warn',
        title: `منفذ شبكة غير قياسي (:${parsed.port})`,
        detail: 'الخدمات الشرعية نادراً ما تطلب من المستخدم تسجيل الدخول عبر منافذ غير قياسية.',
      });
    }

    const params: { key: string; value: string; kind: 'redirect' | 'tracking' | 'normal' }[] = [];
    const cleanUrlObj = new URL(parsed.toString());

    parsed.searchParams.forEach((value, key) => {
      const lower = key.toLowerCase();
      if (REDIRECT_KEYS.has(lower)) {
        params.push({ key, value, kind: 'redirect' });
      } else if (TRACKING_KEYS.has(lower)) {
        params.push({ key, value, kind: 'tracking' });
        cleanUrlObj.searchParams.delete(key);
      } else {
        params.push({ key, value, kind: 'normal' });
      }
    });

    const redirectParams = params.filter((p) => p.kind === 'redirect');
    if (redirectParams.length > 0) {
      findings.push({
        level: 'warn',
        title: 'رصد معاملات إعادة توجيه (Open Redirect Vector)',
        detail: `المعاملات (${redirectParams.map((p) => p.key).join(', ')}) قد تحوّل المستخدم لموقع خارجي بعد الفتح.`,
      });
    }

    const criticalCount = findings.filter((f) => f.level === 'critical').length;
    const warnCount = findings.filter((f) => f.level === 'warn').length;
    const verdict =
      criticalCount > 0 ? 'خطر مرتفع — يُرجّح أنه تصيّد أو تمويه' : warnCount > 0 ? 'مشبوه — يتطلب تحقّقاً' : 'نظيف بنيوياً';

    const defanged = trimmed
      .replace(/^https:\/\//i, 'hxxps[://]')
      .replace(/^http:\/\//i, 'hxxp[://]')
      .replace(/\./g, '[.]');

    return {
      valid: true as const,
      parsed,
      host,
      tld,
      findings,
      params,
      defanged,
      cleanUrl: cleanUrlObj.toString(),
      criticalCount,
      warnCount,
      verdict,
    };
  }, [rawUrl]);

  const copyText = async (id: string, text: string) => {
    await navigator.clipboard?.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1500);
  };

  return (
    <div className="space-y-5">
      <div className="space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <label className="text-xs font-semibold text-[#334155]">
            الرابط المشبوه المراد تفكيكه وتحليله (بدون فتحه):
          </label>
          <div className="flex flex-wrap gap-2">
            {URL_PRESETS.map((p) => (
              <button
                key={p.label}
                type="button"
                onClick={() => setRawUrl(p.url)}
                className="px-2.5 py-1 rounded-md border border-[#E2E8F0] bg-[#F8FAFC] hover:bg-[#EFF6FF] text-[11px] font-medium text-[#334155]"
              >
                {p.label}
              </button>
            ))}
          </div>
        </div>

        <input
          type="text"
          dir="ltr"
          value={rawUrl}
          onChange={(e) => setRawUrl(e.target.value)}
          className="w-full h-11 px-4 rounded-xl border border-[#E2E8F0] bg-[#0B0F19] text-[#E2E8F0] font-mono text-xs focus:outline-none focus:border-[#2563EB]"
        />
      </div>

      {!analysis.valid ? (
        <div className="p-4 rounded-xl border border-[#FECACA] bg-[#FEF2F2] text-xs text-[#B91C1C]">
          {analysis.error}
        </div>
      ) : (
        <div className="space-y-5">
          {/* Verdict Banner */}
          <div
            className={`p-4 rounded-2xl border flex flex-wrap items-center justify-between gap-4 ${
              analysis.criticalCount > 0
                ? 'border-[#FECACA] bg-[#FEF2F2]'
                : analysis.warnCount > 0
                  ? 'border-[#FDE68A] bg-[#FFFBEB]'
                  : 'border-[#BBF7D0] bg-[#F0FDF4]'
            }`}
          >
            <div className="flex items-center gap-3">
              {analysis.criticalCount > 0 ? (
                <ShieldAlert className="w-6 h-6 text-[#DC2626] shrink-0" />
              ) : analysis.warnCount > 0 ? (
                <AlertTriangle className="w-6 h-6 text-[#D97706] shrink-0" />
              ) : (
                <ShieldCheck className="w-6 h-6 text-[#16A34A] shrink-0" />
              )}
              <div>
                <div className="font-display text-sm font-bold text-[#0F172A]">
                  التقييم البنيوي: {analysis.verdict}
                </div>
                <div dir="ltr" className="font-mono text-xs text-[#475569] mt-0.5">
                  Actual Host: {analysis.host} · Path: {analysis.parsed.pathname}
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() =>
                onSaveResult(
                  `فحص رابط: ${analysis.host}`,
                  `الرابط المحايد: ${analysis.defanged}\nالتقييم: ${analysis.verdict}\nالنتائج:\n${analysis.findings
                    .map((f) => `- [${f.level}] ${f.title}: ${f.detail}`)
                    .join('\n')}`
                )
              }
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#0F172A] text-white text-xs font-medium"
            >
              <Save className="w-3.5 h-3.5" />
              <span>حفظ التقرير</span>
            </button>
          </div>

          {/* Defanged & Tracking-Stripped Outputs */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="p-4 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] space-y-2">
              <div className="flex items-center justify-between text-xs font-semibold text-[#0F172A]">
                <span>رابط محايد وآمن للتقارير (Defanged SOC)</span>
                <button
                  type="button"
                  onClick={() => copyText('defanged', analysis.defanged)}
                  className="text-[#2563EB]"
                >
                  {copiedId === 'defanged' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                </button>
              </div>
              <div dir="ltr" className="font-mono text-xs text-[#334155] break-all">
                {analysis.defanged}
              </div>
            </div>

            <div className="p-4 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] space-y-2">
              <div className="flex items-center justify-between text-xs font-semibold text-[#0F172A]">
                <span>الرابط بعد إزالة معاملات التتبع (Clean URL)</span>
                <button
                  type="button"
                  onClick={() => copyText('clean', analysis.cleanUrl)}
                  className="text-[#2563EB]"
                >
                  {copiedId === 'clean' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                </button>
              </div>
              <div dir="ltr" className="font-mono text-xs text-[#334155] break-all">
                {analysis.cleanUrl}
              </div>
            </div>
          </div>

          {/* Findings List */}
          <div className="border border-[#E2E8F0] rounded-2xl divide-y divide-[#E2E8F0] bg-white">
            {analysis.findings.map((item) => (
              <div key={item.title} className="p-4 flex items-start gap-3">
                {item.level === 'critical' ? (
                  <ShieldAlert className="w-4 h-4 text-[#DC2626] shrink-0 mt-0.5" />
                ) : item.level === 'warn' ? (
                  <AlertTriangle className="w-4 h-4 text-[#D97706] shrink-0 mt-0.5" />
                ) : (
                  <ShieldCheck className="w-4 h-4 text-[#16A34A] shrink-0 mt-0.5" />
                )}
                <div>
                  <div className="text-xs font-bold text-[#0F172A]">{item.title}</div>
                  <div className="text-xs text-[#475569] mt-0.5">{item.detail}</div>
                </div>
              </div>
            ))}
          </div>

          {/* Query Parameters Breakdown */}
          {analysis.params.length > 0 && (
            <div className="border border-[#E2E8F0] rounded-2xl overflow-hidden">
              <div className="px-4 py-3 bg-[#F8FAFC] border-b border-[#E2E8F0] flex items-center gap-2 text-xs font-semibold text-[#0F172A]">
                <Link2 className="w-4 h-4 text-[#2563EB]" />
                <span>تفكيك معاملات الاستعلام ({analysis.params.length})</span>
              </div>
              <table className="w-full text-xs text-right">
                <tbody className="divide-y divide-[#E2E8F0]">
                  {analysis.params.map((p, i) => (
                    <tr key={`${p.key}-${i}`}>
                      <td className="py-2.5 px-4 font-mono font-semibold text-[#0F172A] ltr-num">
                        {p.key}
                      </td>
                      <td className="py-2.5 px-4 font-mono text-[#475569] break-all ltr-num">
                        {p.value}
                      </td>
                      <td className="py-2.5 px-4 font-semibold">
                        {p.kind === 'redirect' ? (
                          <span className="text-[#DC2626]">إعادة توجيه</span>
                        ) : p.kind === 'tracking' ? (
                          <span className="text-[#D97706]">معرّف تتبع</span>
                        ) : (
                          <span className="text-[#64748B]">عادي</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
