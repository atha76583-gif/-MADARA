import { ArrowLeft } from 'lucide-react';
import { motion } from 'motion/react';
import { WORKFLOW_PRESETS } from '../data/tools';
import { ToolId } from '../types/tools';
import { ToolIcon } from '../components/ToolIcon';

interface WorkflowsPageProps {
  onLaunchTool: (id: ToolId) => void;
}

export function WorkflowsPage({ onLaunchTool }: WorkflowsPageProps) {
  return (
    <div className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-10">
      <div>
        <p className="text-xs font-semibold text-[#2563EB] mb-1.5">
          سلاسل العمل الجاهزة
        </p>
        <h1 className="font-display text-3xl font-bold text-[#0F172A]">
          مسارات سير العمل الهندسية والإبداعية
        </h1>
        <p className="text-sm sm:text-base text-[#475569] mt-2 max-w-2xl">
          تسلسلات عملية تربط الأدوات البرمجية معاً لإنجاز مهام الإطلاق، فحص الأمان، أو نشر المحتوى التقني بخطوات واضحة.
        </p>
      </div>

      <div className="space-y-6">
        {WORKFLOW_PRESETS.map((wf, idx) => (
          <motion.section
            key={wf.id}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.25, delay: idx * 0.05, ease: [0.16, 1, 0.3, 1] }}
            className="bg-white border border-[#E4E7EC] rounded-2xl p-6 sm:p-8"
          >
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-6 border-b border-[#F1F5F9]">
              <div>
                <span className="text-xs font-medium text-[#2563EB]">{wf.audience}</span>
                <h2 className="font-display text-xl font-bold text-[#0F172A] mt-1">
                  {wf.title}
                </h2>
                <p className="text-sm text-[#475569] mt-1.5">{wf.summary}</p>
              </div>

              <button
                type="button"
                onClick={() => onLaunchTool(wf.steps[0].toolId)}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#0F172A] hover:bg-[#2563EB] text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0 self-start"
              >
                <span>ابدأ بالخطوة الأولى</span>
                <ArrowLeft className="w-4 h-4" />
              </button>
            </div>

            <div className="mt-6 grid grid-cols-1 md:grid-cols-3 gap-5">
              {wf.steps.map((step) => (
                <button
                  key={step.actionTitle}
                  type="button"
                  onClick={() => onLaunchTool(step.toolId)}
                  className="text-right p-5 rounded-xl border border-[#E4E7EC] bg-[#F8FAFC] hover:bg-white hover:border-[#2563EB] transition-all group flex flex-col justify-between gap-4"
                >
                  <div>
                    <div className="w-9 h-9 rounded-lg bg-white border border-[#E4E7EC] group-hover:bg-[#2563EB] group-hover:border-[#2563EB] text-[#0F172A] group-hover:text-white flex items-center justify-center mb-3 transition-colors">
                      <ToolIcon toolId={step.toolId} className="w-4 h-4" />
                    </div>
                    <h3 className="font-display text-sm font-bold text-[#0F172A]">
                      {step.actionTitle}
                    </h3>
                    <p className="text-xs text-[#475569] leading-relaxed mt-1.5">
                      {step.detail}
                    </p>
                  </div>

                  <span className="text-xs font-semibold text-[#2563EB] inline-flex items-center gap-1">
                    <span>فتح الأداة</span>
                    <ArrowLeft className="w-3.5 h-3.5" />
                  </span>
                </button>
              ))}
            </div>
          </motion.section>
        ))}
      </div>
    </div>
  );
}
