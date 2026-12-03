import { useEffect, useMemo, useState } from 'react';
import { CheckCircle2 } from 'lucide-react';
import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import { SOFTWARE_TOOLS } from './data/tools';
import { PageId, SavedResult, SoftwareTool, ToolCategoryId, ToolId } from './types/tools';
import { Header } from './components/Header';
import { Footer } from './components/Footer';
import { QuickLauncherModal } from './components/QuickLauncherModal';
import { HomePage } from './pages/HomePage';
import { DirectoryPage } from './pages/DirectoryPage';
import { WorkspacePage } from './pages/WorkspacePage';
import { WorkflowsPage } from './pages/WorkflowsPage';
import { UploadToolPage } from './pages/UploadToolPage';
import { HistoryPage } from './pages/HistoryPage';
import { InvoiceStudioPage } from './pages/InvoiceStudioPage';

const FAV_STORAGE_KEY = 'midar_fav_tools_v2';
const HISTORY_STORAGE_KEY = 'midar_saved_results_v2';
const CUSTOM_TOOLS_KEY = 'midar_custom_tools_v1';

export default function App() {
  const [currentPage, setCurrentPage] = useState<PageId>('home');
  const [activeToolId, setActiveToolId] = useState<ToolId>('log-ioc-hunter');
  const [selectedCategory, setSelectedCategory] = useState<ToolCategoryId>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [launcherOpen, setLauncherOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const [customTools, setCustomTools] = useState<SoftwareTool[]>(() => {
    try {
      const saved = localStorage.getItem(CUSTOM_TOOLS_KEY);
      if (saved) return JSON.parse(saved);
    } catch {
      // ignore
    }
    return [];
  });

  const [favoriteIds, setFavoriteIds] = useState<ToolId[]>(() => {
    try {
      const saved = localStorage.getItem(FAV_STORAGE_KEY);
      if (saved) return JSON.parse(saved);
    } catch {
      // ignore
    }
    return ['log-ioc-hunter', 'http-headers-audit', 'aes-rsa-vault'];
  });

  const [savedResults, setSavedResults] = useState<SavedResult[]>(() => {
    try {
      const saved = localStorage.getItem(HISTORY_STORAGE_KEY);
      if (saved) return JSON.parse(saved);
    } catch {
      // ignore
    }
    return [];
  });

  const allTools = useMemo(() => [...customTools, ...SOFTWARE_TOOLS], [customTools]);

  useEffect(() => {
    try {
      localStorage.setItem(CUSTOM_TOOLS_KEY, JSON.stringify(customTools));
    } catch {
      // ignore
    }
  }, [customTools]);

  useEffect(() => {
    try {
      localStorage.setItem(FAV_STORAGE_KEY, JSON.stringify(favoriteIds));
    } catch {
      // ignore
    }
  }, [favoriteIds]);

  useEffect(() => {
    try {
      localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(savedResults));
    } catch {
      // ignore
    }
  }, [savedResults]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setLauncherOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 2600);
    return () => clearTimeout(t);
  }, [toast]);

  const navigateTo = (page: PageId) => {
    setCurrentPage(page);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleLaunchTool = (toolId: ToolId) => {
    setActiveToolId(toolId);
    navigateTo('workspace');
  };

  const handleBrowseCategory = (category: ToolCategoryId, search?: string) => {
    setSelectedCategory(category);
    if (search !== undefined) setSearchQuery(search);
    navigateTo('directory');
  };

  const handleToggleFavorite = (toolId: ToolId) => {
    setFavoriteIds((prev) => {
      const exists = prev.includes(toolId);
      const next = exists ? prev.filter((id) => id !== toolId) : [...prev, toolId];
      setToast(exists ? 'تمت الإزالة من المفضلة' : 'تمت الإضافة إلى المفضلة');
      return next;
    });
  };

  const handleSaveResult = (
    toolId: ToolId,
    toolName: string,
    title: string,
    content: string
  ) => {
    const now = new Date();
    const timeStr = `${String(now.getHours()).padStart(2, '0')}:${String(
      now.getMinutes()
    ).padStart(2, '0')}`;
    const entry: SavedResult = {
      id: `res-${Date.now()}`,
      toolId,
      toolName,
      title,
      content,
      createdAt: timeStr,
    };
    setSavedResults((prev) => [entry, ...prev]);
    setToast(`تم حفظ "${title}" في السجل`);
  };

  const handlePublishTool = (tool: SoftwareTool) => {
    setCustomTools((prev) => [tool, ...prev]);
    setToast(`تم نشر الأداة "${tool.name}" وإضافتها إلى المنصة`);
  };

  const handleDeleteCustomTool = (id: ToolId) => {
    setCustomTools((prev) => prev.filter((t) => t.id !== id));
    setFavoriteIds((prev) => prev.filter((fid) => fid !== id));
    if (activeToolId === id) {
      setActiveToolId('json-formatter');
    }
    setToast('تم حذف الأداة المخصصة');
  };

  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-screen flex flex-col bg-[#F7F8FA] text-[#0F172A]">
        <Header
          currentPage={currentPage}
          onNavigate={navigateTo}
          savedCount={savedResults.length}
          onOpenLauncher={() => setLauncherOpen(true)}
        />

        <main className="flex-1">
          <AnimatePresence mode="wait">
            <motion.div
              key={currentPage}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            >
              {currentPage === 'home' && (
                <HomePage
                  tools={allTools}
                  favoriteIds={favoriteIds}
                  onToggleFavorite={handleToggleFavorite}
                  onLaunchTool={handleLaunchTool}
                  onNavigate={navigateTo}
                  onBrowseCategory={handleBrowseCategory}
                />
              )}

              {currentPage === 'invoices' && (
                <InvoiceStudioPage onNotify={(message) => setToast(message)} />
              )}

              {currentPage === 'directory' && (
                <DirectoryPage
                  tools={allTools}
                  selectedCategory={selectedCategory}
                  onCategoryChange={setSelectedCategory}
                  searchQuery={searchQuery}
                  onSearchChange={setSearchQuery}
                  favoriteIds={favoriteIds}
                  onToggleFavorite={handleToggleFavorite}
                  onLaunchTool={handleLaunchTool}
                  onNavigateUpload={() => navigateTo('upload')}
                />
              )}

              {currentPage === 'workspace' && (
                <WorkspacePage
                  tools={allTools}
                  activeToolId={activeToolId}
                  onSelectTool={setActiveToolId}
                  favoriteIds={favoriteIds}
                  onToggleFavorite={handleToggleFavorite}
                  onSaveResult={handleSaveResult}
                  onNavigateDirectory={() => navigateTo('directory')}
                  onNavigateUpload={() => navigateTo('upload')}
                />
              )}

              {currentPage === 'workflows' && (
                <WorkflowsPage onLaunchTool={handleLaunchTool} />
              )}

              {currentPage === 'upload' && (
                <UploadToolPage
                  customTools={customTools}
                  onPublishTool={handlePublishTool}
                  onDeleteTool={handleDeleteCustomTool}
                  onLaunchTool={handleLaunchTool}
                />
              )}

              {currentPage === 'history' && (
                <HistoryPage
                  tools={allTools}
                  favoriteIds={favoriteIds}
                  onToggleFavorite={handleToggleFavorite}
                  savedResults={savedResults}
                  onDeleteResult={(id) =>
                    setSavedResults((prev) => prev.filter((r) => r.id !== id))
                  }
                  onClearResults={() => setSavedResults([])}
                  onLaunchTool={handleLaunchTool}
                  onBrowseDirectory={() => navigateTo('directory')}
                />
              )}
            </motion.div>
          </AnimatePresence>
        </main>

        <Footer onNavigate={navigateTo} />

        <QuickLauncherModal
          isOpen={launcherOpen}
          onClose={() => setLauncherOpen(false)}
          tools={allTools}
          onLaunchTool={handleLaunchTool}
          onOpenInvoices={() => navigateTo('invoices')}
        />

        <AnimatePresence>
          {toast && (
            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 10 }}
              transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
              className="no-print fixed bottom-6 left-6 z-40 bg-[#0B0F19] text-white px-4 py-3 rounded-xl shadow-lg border border-white/10 flex items-center gap-2.5 text-xs sm:text-sm"
              role="status"
              aria-live="polite"
            >
              <CheckCircle2 className="w-4 h-4 text-[#38BDF8] shrink-0" />
              <span>{toast}</span>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </MotionConfig>
  );
}
