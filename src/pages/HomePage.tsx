import { useState } from 'react';
import {
  ArrowLeft,
  Check,
  Copy,
  FileText,
  Search,
  ShieldCheck,
  UploadCloud,
} from 'lucide-react';
import { motion } from 'motion/react';
import { STUDIO_IMAGES, TOOL_CATEGORIES } from '../data/tools';
import { PageId, SoftwareTool, ToolCategoryId, ToolId } from '../types/tools';
import { ToolPreviewCard } from '../components/ToolPreviewCard';

interface HomePageProps {
  tools: SoftwareTool[];
  favoriteIds: ToolId[];
  onToggleFavorite: (id: ToolId) => void;
  onLaunchTool: (id: ToolId) => void;
  onNavigate: (page: PageId) => void;
  onBrowseCategory: (category: ToolCategoryId, search?: string) => void;
}

export function HomePage({
  tools,
  favoriteIds,
  onToggleFavorite,
  onLaunchTool,
  onNavigate,
  onBrowseCategory,
}: HomePageProps) {
  const [heroSearch, setHeroSearch] = useState('');
  const [previewTab, setPreviewTab] = useState<'ioc' | 'aes' | 'headers' | 'json'>('ioc');
  const [copiedPreview, setCopiedPreview] = useState(false);

  const featuredTools = tools.filter((t) => t.featured).slice(0, 6);

  const previewSnippets: Record<
    'ioc' | 'aes' | 'headers' | 'json',
    { title: string; code: string; toolId: ToolId }
  > = {
    ioc: {
      title: 'صائد مؤشرات الاختراق وكشف SQLi/XSS في سجلات الخوادم',
      toolId: 'log-ioc-hunter',
      code: `[CRITICAL] SQL Injection -> 185[.]220[.]101[.]44 (Line #1)\n[CRITICAL] Path Traversal -> hxxp[://]evil[.]zip/passwd\n[CVE]      CVE-2024-3094 extracted · Exported IOC JSON`,
    },
    aes: {
      title: 'خزنة التشفير العسكري AES-256-GCM و PBKDF2 SHA-256',
      toolId: 'aes-rsa-vault',
      code: `ALGO:   AES-256-GCM + PBKDF2 (100,000 iterations)\nSALT:   9f86d081884c7d659a2feaa0c55ad015\nPACKED: MDR1+v9f8kL2xP0mQ7wRt...==`,
    },
    headers: {
      title: 'مدقق ترويسات HTTP وباني سياسة CSP لخوادم Nginx',
      toolId: 'http-headers-audit',
      code: `add_header Strict-Transport-Security "max-age=63072000; preload";\nadd_header Content-Security-Policy "default-src 'self'; frame-ancestors 'none'";\nadd_header X-Content-Type-Options "nosniff";`,
    },
    json: {
      title: 'استوديو JSON واستخراج واجهات TypeScript و CSV',
      toolId: 'json-formatter',
      code: `export interface MadaraModule {\n  platform: "MADARA.com";\n  mode: "local-browser-crypto";\n  toolsCount: ${tools.length};\n}`,
    },
  };

  const activeSnippet = previewSnippets[previewTab];

  const handleCopyPreview = async () => {
    await navigator.clipboard?.writeText(activeSnippet.code);
    setCopiedPreview(true);
    setTimeout(() => setCopiedPreview(false), 1600);
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onBrowseCategory('all', heroSearch.trim());
  };

  const pillars = [
    {
      title: 'مختبر SOC ومؤشرات الاختراق',
      subtitle: 'Log IOC Hunter · Phishing IDN · HTTP CSP',
      image: STUDIO_IMAGES.threat,
      category: 'cyber' as ToolCategoryId,
    },
    {
      title: 'خزنة التشفير والهوية الرقمية',
      subtitle: 'AES-256-GCM · ECDSA PEM · RFC 6238 TOTP',
      image: STUDIO_IMAGES.vault,
      category: 'cyber' as ToolCategoryId,
    },
    {
      title: 'محرك البرمجة والبيانات',
      subtitle: 'JSON → TypeScript/CSV · LCS Diff · Regex',
      image: STUDIO_IMAGES.code,
      category: 'code' as ToolCategoryId,
    },
    {
      title: 'التصميم والوصول الشبكي',
      subtitle: 'WCAG 2.1 · CSS Grid · IPv4 CIDR · QR',
      image: STUDIO_IMAGES.design,
      category: 'design' as ToolCategoryId,
    },
  ];

  return (
    <div className="space-y-16 pb-10">
      {/* Section 1: Authoritative Dark MADARA.com Command Studio Hero */}
      <section className="relative bg-[#0A0F1D] text-white overflow-hidden border-b border-[#1E293B]">
        <img
          src={STUDIO_IMAGES.hero}
          alt="مركز عمليات الأمن السيبراني وتطوير البرمجيات مدارا MADARA.com"
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover opacity-35"
        />
        <div className="absolute inset-0 bg-gradient-to-l from-[#0A0F1D] via-[#0A0F1D]/88 to-[#0A0F1D]/55" />

        <div className="relative z-10 max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8 py-14 lg:py-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch">
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
              className="lg:col-span-6 flex flex-col justify-center"
            >
              <p className="font-mono text-xs font-semibold text-[#60A5FA] mb-3 ltr-num">
                MADARA.com · CYBER DEFENSE & SOFTWARE TOOLS SUITE
              </p>

              <h1 className="font-display text-3xl sm:text-4xl lg:text-[2.85rem] font-bold text-white leading-[1.22]">
                منصة مدارا MADARA.com للأمن السيبراني والأدوات البرمجية
              </h1>

              <p className="text-base text-[#CBD5E1] leading-relaxed mt-5 max-w-xl">
                مختبر سيبراني وهندسي متكامل يجمع 16 أداة متخصصة من صائد مؤشرات الاختراق SOC وتشفير AES-256-GCM وتدقيق ترويسات HTTP/CSP وفحص روابط التصيّد، إلى استوديو الفواتير الإلكترونية — بسرعة وخصوصية كاملة داخل متصفحك.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-3.5">
                <button
                  type="button"
                  onClick={() => onBrowseCategory('cyber')}
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-sm font-semibold transition-colors whitespace-nowrap shrink-0"
                >
                  <ShieldCheck className="w-4 h-4" />
                  <span>استكشف الأدوات السيبرانية</span>
                  <ArrowLeft className="w-4 h-4" />
                </button>

                <button
                  type="button"
                  onClick={() => onNavigate('invoices')}
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-xl border border-white/20 bg-white/10 hover:bg-white/15 text-white text-sm font-medium transition-colors whitespace-nowrap shrink-0"
                >
                  <FileText className="w-4 h-4" />
                  <span>استوديو الفواتير والمحاسبة</span>
                </button>
              </div>
            </motion.div>

            {/* Interactive Live MADARA Console inside Hero */}
            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.34, delay: 0.05, ease: [0.16, 1, 0.3, 1] }}
              className="lg:col-span-6 bg-[#0F172A]/95 backdrop-blur-md rounded-2xl border border-white/15 shadow-2xl overflow-hidden flex flex-col justify-between min-h-[340px]"
            >
              <div className="px-4 sm:px-5 py-3.5 border-b border-white/10 flex items-center justify-between gap-3 overflow-x-auto">
                <div className="flex items-center gap-1.5 shrink-0">
                  {(
                    [
                      { id: 'ioc', label: 'IOC Hunter' },
                      { id: 'aes', label: 'AES-256' },
                      { id: 'headers', label: 'HTTP / CSP' },
                      { id: 'json', label: 'TypeScript' },
                    ] as const
                  ).map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setPreviewTab(tab.id)}
                      className={`px-3 py-1.5 rounded-lg font-mono text-xs transition-colors whitespace-nowrap ${
                        previewTab === tab.id
                          ? 'bg-[#2563EB] text-white font-semibold'
                          : 'text-[#94A3B8] hover:text-white hover:bg-white/5'
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={handleCopyPreview}
                  className="inline-flex items-center gap-1.5 text-xs text-[#94A3B8] hover:text-white shrink-0"
                >
                  {copiedPreview ? (
                    <Check className="w-3.5 h-3.5 text-[#38BDF8]" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                  <span>{copiedPreview ? 'تم النسخ' : 'نسخ'}</span>
                </button>
              </div>

              <div className="p-6 flex-1 flex flex-col justify-between">
                <div>
                  <div className="text-xs font-medium text-[#93C5FD] mb-3">
                    {activeSnippet.title}
                  </div>
                  <pre
                    dir="ltr"
                    className="font-mono text-xs sm:text-sm text-[#E2E8F0] leading-relaxed overflow-x-auto"
                  >
                    <code>{activeSnippet.code}</code>
                  </pre>
                </div>

                <div className="pt-5 mt-6 border-t border-white/10 flex items-center justify-between gap-4">
                  <span className="text-xs text-[#94A3B8] tabular-nums">
                    {tools.length} أداة سيبرانية وبرمجية متاحة
                  </span>
                  <button
                    type="button"
                    onClick={() => onLaunchTool(activeSnippet.toolId)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-white text-[#0F172A] hover:bg-[#DBEAFE] text-xs font-semibold transition-colors whitespace-nowrap"
                  >
                    <span>تشغيل هذه الأداة</span>
                    <ArrowLeft className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </motion.div>
          </div>

          {/* Search & Category Bar */}
          <div className="mt-10 pt-7 border-t border-white/10 flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-5">
            <form onSubmit={handleSearchSubmit} className="relative w-full lg:w-80 shrink-0">
              <Search className="w-4 h-4 text-[#94A3B8] absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={heroSearch}
                onChange={(e) => setHeroSearch(e.target.value)}
                placeholder="ابحث في MADARA: AES، IOC، CSP، TOTP..."
                className="w-full h-11 pr-10 pl-4 rounded-xl border border-white/15 bg-white/10 text-sm text-white placeholder:text-[#94A3B8] focus:outline-none focus:border-[#60A5FA]"
              />
            </form>

            <div className="flex items-center gap-2 overflow-x-auto pb-1 lg:pb-0">
              {TOOL_CATEGORIES.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => onBrowseCategory(cat.id)}
                  className="px-3.5 py-2 rounded-lg text-xs font-medium bg-white/10 text-[#E2E8F0] hover:bg-[#2563EB] hover:text-white transition-colors whitespace-nowrap shrink-0"
                >
                  {cat.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Section 2: 4 Visual Cyber & Software Pillars */}
      <section className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {pillars.map((pil) => (
            <button
              key={pil.title}
              type="button"
              onClick={() => onBrowseCategory(pil.category)}
              className="group relative aspect-[4/3] rounded-2xl overflow-hidden border border-[#E2E8F0] text-right bg-[#0A0F1D]"
            >
              <img
                src={pil.image}
                alt={pil.title}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.04]"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/88 via-black/40 to-transparent flex flex-col justify-end p-5">
                <div className="font-mono text-[11px] text-[#93C5FD] truncate ltr-num">
                  {pil.subtitle}
                </div>
                <div className="font-display text-base font-bold text-white mt-1 flex items-center justify-between gap-2">
                  <span>{pil.title}</span>
                  <ArrowLeft className="w-4 h-4 shrink-0 transition-transform group-hover:-translate-x-1" />
                </div>
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* Section 3: Featured Cybersecurity Tools Showcase */}
      <section className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <p className="text-xs font-semibold text-[#2563EB] mb-1.5">
              مختبر MADARA للأمن السيبراني
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#0F172A]">
              أقوى الأدوات السيبرانية والدفاعية المتقدمة
            </h2>
          </div>

          <button
            type="button"
            onClick={() => onNavigate('directory')}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#2563EB] hover:text-[#1D4ED8] transition-colors whitespace-nowrap shrink-0"
          >
            <span>استعراض جميع الأدوات ({tools.length})</span>
            <ArrowLeft className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {featuredTools.map((tool) => (
            <ToolPreviewCard
              key={tool.id}
              tool={tool}
              isFavorite={favoriteIds.includes(tool.id)}
              onToggleFavorite={onToggleFavorite}
              onLaunch={onLaunchTool}
            />
          ))}
        </div>
      </section>

      {/* Section 4: Flagship Commercial Product Showcase */}
      <section className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8">
        <div className="bg-[#0A0F1D] text-white border border-[#1E293B] rounded-2xl p-8 sm:p-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-8 space-y-3">
              <p className="font-mono text-xs font-semibold text-[#60A5FA] ltr-num">
                MADARA.com COMMERCIAL SUITE
              </p>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-white">
                استوديو الفواتير الضريبية وعروض الأسعار والمحاسبة
              </h2>
              <p className="text-sm sm:text-base text-[#CBD5E1] leading-relaxed">
                منظومة فواتير وعروض أسعار احترافية ثنائية اللغة برمز QR ضريبي مشفّر بنظام ZATCA TLV، طباعة A4 فورية، دفتر عملاء وخدمات، وتقارير مالية CSV وJSON.
              </p>
            </div>

            <div className="lg:col-span-4 flex flex-wrap lg:justify-end gap-3">
              <button
                type="button"
                onClick={() => onNavigate('invoices')}
                className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-sm font-semibold transition-colors whitespace-nowrap"
              >
                <FileText className="w-4 h-4" />
                <span>افتح استوديو الفواتير</span>
                <ArrowLeft className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Section 5: Upload Your Own Tool & Workflows Banner */}
      <section className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8">
        <div className="bg-white border border-[#E2E8F0] rounded-2xl p-8 sm:p-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-7 space-y-2.5">
              <p className="text-xs font-semibold text-[#2563EB]">
                منصة قابلة للتوسيع بأدواتك
              </p>
              <h2 className="font-display text-2xl font-bold text-[#0F172A]">
                ارفع أداتك الأمنية أو البرمجية الخاصة داخل MADARA.com
              </h2>
              <p className="text-sm text-[#475569] leading-relaxed">
                أضف ملف أداة HTML/JS أو دالة JavaScript مخصصة لمعالجة النصوص والسجلات ليتم نشرها فوراً وتشغيلها في بيئة معزولة وآمنة.
              </p>
            </div>

            <div className="lg:col-span-5 flex flex-wrap lg:justify-end gap-3">
              <button
                type="button"
                onClick={() => onNavigate('upload')}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-[#0F172A] hover:bg-[#2563EB] text-white text-sm font-semibold transition-colors whitespace-nowrap"
              >
                <UploadCloud className="w-4 h-4" />
                <span>رفع أداة جديدة</span>
              </button>
              <button
                type="button"
                onClick={() => onNavigate('workflows')}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl border border-[#CBD5E1] bg-white hover:bg-[#F8FAFC] text-[#0F172A] text-sm font-medium transition-colors whitespace-nowrap"
              >
                <span>مسارات الاستجابة والعمل</span>
              </button>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
