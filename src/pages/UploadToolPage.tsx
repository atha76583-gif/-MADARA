import { ChangeEvent, useState } from 'react';
import { ArrowLeft, CheckCircle2, Code2, Download, FileUp, Play, Trash2, UploadCloud } from 'lucide-react';
import { TOOL_CATEGORIES } from '../data/tools';
import { SoftwareTool, ToolCategoryId, ToolId } from '../types/tools';
import { runScriptInWorker } from '../tools/CustomToolRunner';

interface UploadToolPageProps {
  customTools: SoftwareTool[];
  onPublishTool: (tool: SoftwareTool) => void;
  onDeleteTool: (id: ToolId) => void;
  onLaunchTool: (id: ToolId) => void;
}

const SCRIPT_TEMPLATES = [
  {
    name: 'عدّاد تكرار الكلمات',
    placeholder: 'اكتب فقرة نصية لحساب أكثر الكلمات تكراراً...',
    script: `const words = input.trim().toLowerCase().split(/\\s+/).filter(Boolean);
const freq = {};
for (const w of words) freq[w] = (freq[w] || 0) + 1;
return Object.entries(freq)
  .sort((a, b) => b[1] - a[1])
  .map(([word, count]) => word + ': ' + count)
  .join('\\n');`,
  },
  {
    name: 'حاسبة الضريبة 15% والخصم',
    placeholder: 'أدخل السعر الأساسي (مثال: 1000)',
    script: `const price = parseFloat(input);
if (isNaN(price)) return 'يرجى إدخال رقم صحيح';
const vat = price * 0.15;
const total = price + vat;
return 'السعر الأساسي: ' + price.toFixed(2) + '\\nضريبة القيمة المضافة (15%): ' + vat.toFixed(2) + '\\nالإجمالي النهائي: ' + total.toFixed(2);`,
  },
  {
    name: 'مستخرج مفاتيح JSON',
    placeholder: '{"name":"MADARA.com","version":2,"active":true}',
    script: `const obj = JSON.parse(input);
return Object.keys(obj).join('\\n');`,
  },
];

const SAMPLE_HTML_TOOL = `<!doctype html>
<html lang="ar" dir="rtl">
<head>
<meta charset="UTF-8" />
<style>
  body { font-family: system-ui, sans-serif; padding: 24px; background: #f8fafc; color: #0f172a; }
  .box { max-width: 480px; margin: auto; background: #fff; padding: 24px; border-radius: 14px; border: 1px solid #e2e8f0; }
  input, button { width: 100%; padding: 10px; margin-top: 10px; border-radius: 8px; border: 1px solid #cbd5e1; box-sizing: border-box; }
  button { background: #2563eb; color: #fff; border: none; font-weight: 600; cursor: pointer; }
  .res { margin-top: 16px; font-weight: 700; color: #1d4ed8; }
</style>
</head>
<body>
  <div class="box">
    <h3>حاسبة نسبة الإنجاز السريعة</h3>
    <input id="done" type="number" placeholder="المهام المنجزة" value="14" />
    <input id="total" type="number" placeholder="إجمالي المهام" value="20" />
    <button onclick="calc()">احسب النسبة</button>
    <div id="out" class="res"></div>
  </div>
  <script>
    function calc() {
      const d = Number(document.getElementById('done').value) || 0;
      const t = Number(document.getElementById('total').value) || 1;
      document.getElementById('out').textContent = 'نسبة الإنجاز: ' + ((d / t) * 100).toFixed(1) + '%';
    }
    calc();
  </script>
</body>
</html>`;

export function UploadToolPage({
  customTools,
  onPublishTool,
  onDeleteTool,
  onLaunchTool,
}: UploadToolPageProps) {
  const [uploadMode, setUploadMode] = useState<'script' | 'html'>('script');

  // Shared metadata
  const [name, setName] = useState('');
  const [englishName, setEnglishName] = useState('');
  const [category, setCategory] = useState<Exclude<ToolCategoryId, 'all'>>('custom');
  const [tagline, setTagline] = useState('');
  const [description, setDescription] = useState('');

  // Script mode
  const [inputPlaceholder, setInputPlaceholder] = useState('أدخل النص أو البيانات هنا...');
  const [scriptBody, setScriptBody] = useState(SCRIPT_TEMPLATES[0].script);
  const [testInput, setTestInput] = useState('منصة مدارا MADARA.com أداة سريعة أداة دقيقة');
  const [testOutput, setTestOutput] = useState('');
  const [testError, setTestError] = useState<string | null>(null);

  // HTML mode
  const [htmlCode, setHtmlCode] = useState(SAMPLE_HTML_TOOL);
  const [uploadedFileName, setUploadedFileName] = useState<string | null>(null);

  const [publishedSuccess, setPublishedSuccess] = useState<string | null>(null);

  const handleTestScript = async () => {
    setTestError(null);
    try {
      const res = await runScriptInWorker(scriptBody, testInput);
      setTestOutput(res);
    } catch (err) {
      setTestError(err instanceof Error ? err.message : 'خطأ في السكربت');
    }
  };

  const handleHtmlFileUpload = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadedFileName(file.name);
    if (!name.trim()) {
      setName(file.name.replace(/\.(html?|txt)$/i, ''));
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setHtmlCode(reader.result);
      }
    };
    reader.readAsText(file);
  };

  const downloadSampleHtml = () => {
    const blob = new Blob([SAMPLE_HTML_TOOL], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'sample-widget-tool.html';
    a.click();
    URL.revokeObjectURL(url);
  };

  const handlePublish = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !tagline.trim()) return;

    const catObj = TOOL_CATEGORIES.find((c) => c.id === category);
    const id: ToolId = `custom-${Date.now()}`;
    const newTool: SoftwareTool = {
      id,
      name: name.trim(),
      englishName: englishName.trim() || 'Custom Utility',
      tagline: tagline.trim(),
      description: description.trim() || tagline.trim(),
      category,
      categoryLabel: catObj?.label ?? 'أدواتي المرفوعة',
      featured: false,
      runtimeNote: uploadMode === 'html' ? 'تطبيق HTML مرفوع · معزول' : 'سكربت برمجي مخصص',
      capabilities: [
        uploadMode === 'html' ? 'واجهة HTML/JS مستقلة' : 'تنفيذ آمن داخل Web Worker',
        'متاحة في المكتبة والبحث السريع',
      ],
      shortcutHint: String(11 + customTools.length),
      previewSample:
        uploadMode === 'html'
          ? '<!doctype html>\n<!-- Custom HTML Widget -->'
          : scriptBody.split('\n').slice(0, 3).join('\n'),
      isCustom: true,
      customKind: uploadMode,
      customHtml: uploadMode === 'html' ? htmlCode : undefined,
      customScript: uploadMode === 'script' ? scriptBody : undefined,
      customInputPlaceholder: inputPlaceholder,
      createdAt: new Date().toLocaleDateString('ar-SA'),
    };

    onPublishTool(newTool);
    setPublishedSuccess(newTool.name);
    setName('');
    setEnglishName('');
    setTagline('');
    setDescription('');
    setUploadedFileName(null);
  };

  return (
    <div className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-12">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold text-[#2563EB] mb-1.5">
            توسيع المنصة بأدواتك الخاصة
          </p>
          <h1 className="font-display text-3xl font-bold text-[#0F172A]">
            رفع ونشر أداة إلكترونية جديدة
          </h1>
          <p className="text-sm sm:text-base text-[#475569] mt-2 max-w-2xl">
            ارفع ملف أداة HTML/JavaScript جاهزة أو أنشئ أداة معالجة برمجية مخصصة ليتم إضافتها وتشغيلها مباشرة في مساحة العمل ومكتبة الأدوات.
          </p>
        </div>

        <div className="flex items-center gap-1.5 p-1 rounded-xl bg-[#F1F5F9] self-start">
          <button
            type="button"
            onClick={() => setUploadMode('script')}
            className={`px-4 py-2 rounded-lg text-xs font-medium transition-colors ${
              uploadMode === 'script'
                ? 'bg-white text-[#0F172A] shadow-sm font-semibold'
                : 'text-[#475569]'
            }`}
          >
            منشئ سكربت برمجي (JS)
          </button>
          <button
            type="button"
            onClick={() => setUploadMode('html')}
            className={`px-4 py-2 rounded-lg text-xs font-medium transition-colors ${
              uploadMode === 'html'
                ? 'bg-white text-[#0F172A] shadow-sm font-semibold'
                : 'text-[#475569]'
            }`}
          >
            رفع ملف أداة HTML متكاملة
          </button>
        </div>
      </div>

      {publishedSuccess && (
        <div className="p-5 rounded-2xl bg-[#ECFDF5] border border-[#A7F3D0] flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-2.5 text-[#047857] font-semibold text-sm">
            <CheckCircle2 className="w-5 h-5" />
            <span>تم نشر الأداة &ldquo;{publishedSuccess}&rdquo; بنجاح في المكتبة ومساحة العمل!</span>
          </div>
          {customTools[0] && (
            <button
              type="button"
              onClick={() => onLaunchTool(customTools[0].id)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#047857] text-white text-xs font-semibold"
            >
              <span>تشغيل الأداة الآن</span>
              <ArrowLeft className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      )}

      <form onSubmit={handlePublish} className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left / Start: Tool Metadata */}
        <div className="lg:col-span-5 bg-white border border-[#E4E7EC] rounded-2xl p-6 sm:p-7 space-y-4">
          <h2 className="font-display text-lg font-bold text-[#0F172A]">
            1. بطاقة تعريف الأداة
          </h2>

          <div>
            <label className="block text-xs font-semibold text-[#334155] mb-1.5">
              اسم الأداة (بالعربية) *
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="مثال: حاسبة الضريبة السريعة"
              className="w-full h-10 px-3.5 rounded-lg border border-[#CBD5E1] text-sm focus:outline-none focus:border-[#2563EB]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#334155] mb-1.5">
                الاسم التقني بالإنجليزية
              </label>
              <input
                type="text"
                dir="ltr"
                value={englishName}
                onChange={(e) => setEnglishName(e.target.value)}
                placeholder="VAT Calculator"
                className="w-full h-10 px-3.5 rounded-lg border border-[#CBD5E1] text-sm font-mono focus:outline-none focus:border-[#2563EB]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#334155] mb-1.5">
                التصنيف
              </label>
              <select
                value={category}
                onChange={(e) =>
                  setCategory(e.target.value as Exclude<ToolCategoryId, 'all'>)
                }
                className="w-full h-10 px-3 rounded-lg border border-[#CBD5E1] bg-white text-sm"
              >
                {TOOL_CATEGORIES.filter((c) => c.id !== 'all').map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#334155] mb-1.5">
              وصف مختصر يظهر في البطاقة *
            </label>
            <input
              type="text"
              required
              value={tagline}
              onChange={(e) => setTagline(e.target.value)}
              placeholder="جملة واحدة تصف وظيفة الأداة وفائدتها"
              className="w-full h-10 px-3.5 rounded-lg border border-[#CBD5E1] text-sm focus:outline-none focus:border-[#2563EB]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#334155] mb-1.5">
              شرح تفصيلي (اختياري)
            </label>
            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="تفاصيل المدخلات والمخرجات وحالات الاستخدام..."
              className="w-full p-3.5 rounded-lg border border-[#CBD5E1] text-sm focus:outline-none focus:border-[#2563EB]"
            />
          </div>

          <button
            type="submit"
            className="w-full h-11 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors"
          >
            <UploadCloud className="w-4 h-4" />
            <span>نشر وإضافة الأداة إلى المنصة</span>
          </button>
        </div>

        {/* Right / End: Tool Implementation Engine */}
        <div className="lg:col-span-7 bg-white border border-[#E4E7EC] rounded-2xl p-6 sm:p-7 space-y-5">
          {uploadMode === 'script' ? (
            <>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="font-display text-lg font-bold text-[#0F172A]">
                  2. منطق التشغيل البرمجي (JavaScript)
                </h2>
                <div className="flex flex-wrap gap-1.5">
                  {SCRIPT_TEMPLATES.map((tpl) => (
                    <button
                      key={tpl.name}
                      type="button"
                      onClick={() => {
                        setScriptBody(tpl.script);
                        setInputPlaceholder(tpl.placeholder);
                        if (!name) setName(tpl.name);
                      }}
                      className="px-2.5 py-1.5 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] hover:bg-white text-xs text-[#334155]"
                    >
                      قالب: {tpl.name}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#475569] mb-1.5">
                  تلميح حقل الإدخال للمستخدم
                </label>
                <input
                  type="text"
                  value={inputPlaceholder}
                  onChange={(e) => setInputPlaceholder(e.target.value)}
                  className="w-full h-9 px-3 rounded-lg border border-[#CBD5E1] text-xs"
                />
              </div>

              <div>
                <div className="flex items-center justify-between text-xs mb-1.5">
                  <span className="font-semibold text-[#0F172A]">
                    جسم الدالة — المتغير المتاح هو{' '}
                    <code className="font-mono text-[#2563EB]">input</code>
                  </span>
                  <span className="font-mono text-[#64748B] ltr-num">function(input) {'{ ... }'}</span>
                </div>
                <textarea
                  rows={7}
                  dir="ltr"
                  value={scriptBody}
                  onChange={(e) => setScriptBody(e.target.value)}
                  className="w-full p-4 rounded-xl bg-[#0B0F19] text-[#E2E8F0] font-mono text-xs leading-relaxed border border-[#1E293B] focus:outline-none focus:border-[#38BDF8]"
                />
              </div>

              {/* Live Sandbox Tester */}
              <div className="p-4 rounded-xl border border-[#E4E7EC] bg-[#F8FAFC] space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-[#0F172A]">
                    اختبار الأداة قبل النشر
                  </span>
                  <button
                    type="button"
                    onClick={handleTestScript}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0F172A] hover:bg-[#2563EB] text-white text-xs font-semibold"
                  >
                    <Play className="w-3.5 h-3.5" />
                    <span>تشغيل التجربة</span>
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <textarea
                    rows={3}
                    value={testInput}
                    onChange={(e) => setTestInput(e.target.value)}
                    placeholder="مدخل تجريبي..."
                    className="w-full p-3 rounded-lg border border-[#CBD5E1] bg-white font-mono text-xs"
                  />
                  <div className="p-3 rounded-lg bg-[#0B0F19] text-[#86EFAC] font-mono text-xs overflow-auto max-h-24">
                    {testError ? (
                      <span className="text-[#FCA5A5]">{testError}</span>
                    ) : (
                      <pre className="whitespace-pre-wrap">{testOutput || '// النتيجة ستظهر هنا'}</pre>
                    )}
                  </div>
                </div>
              </div>
            </>
          ) : (
            <>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="font-display text-lg font-bold text-[#0F172A]">
                  2. رفع ملف أداة HTML تفاعلية
                </h2>
                <button
                  type="button"
                  onClick={downloadSampleHtml}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#2563EB] hover:underline"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>تحميل قالب HTML جاهز للتجربة</span>
                </button>
              </div>

              <label className="block border-2 border-dashed border-[#CBD5E1] hover:border-[#2563EB] rounded-2xl p-6 text-center bg-[#F8FAFC] cursor-pointer transition-colors">
                <FileUp className="w-8 h-8 text-[#2563EB] mx-auto mb-2" />
                <div className="text-sm font-semibold text-[#0F172A]">
                  {uploadedFileName
                    ? `تم تحميل الملف: ${uploadedFileName}`
                    : 'اضغط لاختيار ملف .html من جهازك'}
                </div>
                <div className="text-xs text-[#64748B] mt-1">
                  يدعم HTML5 + CSS + JavaScript في بيئة تشغيل معزولة وآمنة
                </div>
                <input
                  type="file"
                  accept=".html,.htm"
                  onChange={handleHtmlFileUpload}
                  className="sr-only"
                />
              </label>

              <div>
                <label className="block text-xs font-semibold text-[#0F172A] mb-1.5">
                  أو عدّل كود HTML مباشرة
                </label>
                <textarea
                  rows={8}
                  dir="ltr"
                  value={htmlCode}
                  onChange={(e) => setHtmlCode(e.target.value)}
                  className="w-full p-4 rounded-xl bg-[#0B0F19] text-[#E2E8F0] font-mono text-xs leading-relaxed border border-[#1E293B]"
                />
              </div>
            </>
          )}
        </div>
      </form>

      {/* Uploaded Tools Manager */}
      <section className="space-y-4">
        <h2 className="font-display text-xl font-bold text-[#0F172A]">
          الأدوات المرفوعة من قبلك ({customTools.length})
        </h2>

        {customTools.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {customTools.map((tool) => (
              <div
                key={tool.id}
                className="bg-white border border-[#E4E7EC] rounded-2xl p-5 flex flex-col justify-between gap-4"
              >
                <div>
                  <div className="flex items-center justify-between text-xs text-[#64748B] mb-2">
                    <span>{tool.categoryLabel}</span>
                    <span>{tool.customKind === 'html' ? 'ملف HTML' : 'سكربت JS'}</span>
                  </div>
                  <div className="flex items-center gap-2.5">
                    <Code2 className="w-5 h-5 text-[#2563EB] shrink-0" />
                    <h3 className="font-display text-base font-bold text-[#0F172A] truncate">
                      {tool.name}
                    </h3>
                  </div>
                  <p className="text-xs text-[#475569] mt-2 line-clamp-2">{tool.tagline}</p>
                </div>

                <div className="pt-3 border-t border-[#F1F5F9] flex items-center justify-between">
                  <button
                    type="button"
                    onClick={() => onDeleteTool(tool.id)}
                    className="inline-flex items-center gap-1 text-xs text-[#DC2626] hover:underline"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>حذف</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => onLaunchTool(tool.id)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#0F172A] hover:bg-[#2563EB] text-white text-xs font-semibold transition-colors"
                  >
                    <span>تشغيل</span>
                    <ArrowLeft className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="bg-white border border-[#E4E7EC] rounded-2xl p-8 text-center text-sm text-[#64748B]">
            لم تقم برفع أي أداة مخصصة بعد. استخدم النموذج أعلاه لإنشاء أول أداة خاصة بك.
          </div>
        )}
      </section>
    </div>
  );
}
