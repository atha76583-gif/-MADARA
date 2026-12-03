import { PageId } from '../types/tools';

interface FooterProps {
  onNavigate: (page: PageId) => void;
}

export function Footer({ onNavigate }: FooterProps) {
  return (
    <footer className="no-print bg-white border-t border-[#E4E7EC] mt-20">
      <div className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-10">
          <div className="md:col-span-5">
            <div className="font-display text-xl font-bold text-[#0F172A]">
              مدارا · MADARA.com
            </div>
            <p className="text-sm text-[#475569] leading-relaxed mt-3 max-w-md">
              منصة متكاملة للأدوات السيبرانية والبرمجية واستوديو الفواتير الضريبية تعمل بالكامل داخل المتصفح بسرعة وخصوصية تامة، مع دعم رفع وتشغيل أدواتك الخاصة في بيئة معزولة.
            </p>
          </div>

          <div className="md:col-span-3">
            <h4 className="font-display text-sm font-bold text-[#0F172A] mb-4">
              أقسام المنصة
            </h4>
            <ul className="space-y-2.5 text-sm text-[#475569]">
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('home')}
                  className="hover:text-[#2563EB] transition-colors"
                >
                  الصفحة الرئيسية
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('invoices')}
                  className="hover:text-[#2563EB] transition-colors font-semibold text-[#0F172A]"
                >
                  استوديو الفواتير الإلكترونية
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('directory')}
                  className="hover:text-[#2563EB] transition-colors"
                >
                  مكتبة الأدوات الكاملة
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('workspace')}
                  className="hover:text-[#2563EB] transition-colors"
                >
                  مساحة العمل التفاعلية
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('workflows')}
                  className="hover:text-[#2563EB] transition-colors"
                >
                  مسارات سير العمل
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('upload')}
                  className="hover:text-[#2563EB] transition-colors"
                >
                  رفع ونشر أداة جديدة
                </button>
              </li>
            </ul>
          </div>

          <div className="md:col-span-4">
            <h4 className="font-display text-sm font-bold text-[#0F172A] mb-4">
              الخصوصية والمعالجة المحلية
            </h4>
            <ul className="space-y-2.5 text-sm text-[#475569]">
              <li>جميع العمليات الحسابية والتشفير تتم محلياً في جهازك</li>
              <li>تشغيل الأدوات المرفوعة داخل بيئة معزولة وآمنة</li>
              <li>حفظ النتائج والأدوات المرفوعة في تخزين المتصفح المحلي</li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('history')}
                  className="hover:text-[#2563EB] transition-colors"
                >
                  إدارة السجل والمفضلة
                </button>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-12 pt-6 border-t border-[#F1F5F9] flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#64748B]">
          <span>© 2026 MADARA.com · منصة مدارا للأمن السيبراني والأدوات البرمجية. جميع الحقوق محفوظة.</span>
          <span>معالجة محلية مشفّرة · دعم كامل للغة العربية RTL</span>
        </div>
      </div>
    </footer>
  );
}
