import { useState } from 'react';
import { Command, Menu, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { PageId } from '../types/tools';

interface HeaderProps {
  currentPage: PageId;
  onNavigate: (page: PageId) => void;
  savedCount: number;
  onOpenLauncher: () => void;
}

const NAV_ITEMS: { id: PageId; label: string }[] = [
  { id: 'home', label: 'الرئيسية' },
  { id: 'invoices', label: 'استوديو الفواتير' },
  { id: 'directory', label: 'مكتبة الأدوات' },
  { id: 'workspace', label: 'مساحة العمل' },
  { id: 'upload', label: 'رفع أداة' },
];

export function Header({
  currentPage,
  onNavigate,
  savedCount,
  onOpenLauncher,
}: HeaderProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleNavClick = (page: PageId) => {
    onNavigate(page);
    setMobileMenuOpen(false);
  };

  return (
    <header className="no-print sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-[#E4E7EC]">
      <div className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single-line Brand Wordmark */}
        <button
          type="button"
          onClick={() => handleNavClick('home')}
          className="font-display text-lg sm:text-xl font-bold tracking-tight text-[#0F172A] hover:text-[#2563EB] transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#2563EB]"
        >
          مدارا · MADARA.com
        </button>

        {/* Zone 2: 5 Single-Line Navigation Links */}
        <nav className="hidden md:flex items-center gap-7" aria-label="التنقل الرئيسي">
          {NAV_ITEMS.map((item) => {
            const isActive =
              currentPage === item.id ||
              (item.id === 'directory' && currentPage === 'workflows');
            const label =
              item.id === 'history' && savedCount > 0
                ? `${item.label} (${savedCount})`
                : item.label;

            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavClick(item.id)}
                className={`relative py-2 text-sm font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#2563EB] ${
                  isActive ? 'text-[#0F172A]' : 'text-[#475569] hover:text-[#0F172A]'
                }`}
              >
                <span>{label}</span>
                {isActive && (
                  <motion.span
                    layoutId="studio-nav-underline"
                    transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
                    className="absolute inset-x-0 bottom-0 h-[2px] bg-[#2563EB]"
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: 1 Primary Action */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={onOpenLauncher}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-[#0F172A] hover:bg-[#2563EB] rounded-lg transition-colors duration-150 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2563EB]"
          >
            <Command className="w-4 h-4 shrink-0" />
            <span>تشغيل سريع</span>
          </button>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-label={mobileMenuOpen ? 'إغلاق القائمة' : 'فتح القائمة'}
            className="md:hidden inline-flex items-center justify-center w-11 h-11 rounded-lg border border-[#E4E7EC] text-[#0F172A] hover:bg-[#F8FAFC]"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Nav */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <motion.nav
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            className="md:hidden bg-white border-b border-[#E4E7EC] px-4 py-3 flex flex-col gap-1"
            aria-label="قائمة الجوال"
          >
            {NAV_ITEMS.map((item) => {
              const isActive = currentPage === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNavClick(item.id)}
                  className={`w-full text-right px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                    isActive
                      ? 'bg-[#EFF6FF] text-[#2563EB]'
                      : 'text-[#334155] hover:bg-[#F8FAFC]'
                  }`}
                >
                  {item.id === 'history' && savedCount > 0
                    ? `${item.label} (${savedCount})`
                    : item.label}
                </button>
              );
            })}
            <button
              type="button"
              onClick={() => handleNavClick('history')}
              className={`w-full text-right px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                currentPage === 'history'
                  ? 'bg-[#EFF6FF] text-[#2563EB]'
                  : 'text-[#334155] hover:bg-[#F8FAFC]'
              }`}
            >
              {savedCount > 0 ? `سجل المخرجات (${savedCount})` : 'سجل المخرجات'}
            </button>
            <button
              type="button"
              onClick={() => handleNavClick('workflows')}
              className={`w-full text-right px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                currentPage === 'workflows'
                  ? 'bg-[#EFF6FF] text-[#2563EB]'
                  : 'text-[#334155] hover:bg-[#F8FAFC]'
              }`}
            >
              مسارات سير العمل
            </button>
          </motion.nav>
        )}
      </AnimatePresence>
    </header>
  );
}
