import { ReactNode, useMemo, useState } from 'react';
import { BookmarkPlus, Download } from 'lucide-react';

interface ToolProps {
  onSaveResult: (title: string, content: string) => void;
}

const SAMPLE_MD = `# توثيق واجهة برمجة التطبيقات
## نظرة عامة
هذه وثيقة تقنية مكتوبة بصيغة **Markdown** مع دعم *الخط المائل* والروابط الآمنة مثل [مدارا MADARA.com](https://madara.com) والكود المضمن \`npm run build\`.

- [x] التحقق من دعم الجداول العربية
- [x] تصدير بصيغتي Markdown و HTML
- [ ] ربط المستند مع مستودع المشروع

| الوحدة | الوظيفة | الحالة |
| --- | --- | --- |
| JSON Studio | تنسيق وتحويل TypeScript | نشط |
| Regex Lab | تحليل النصوص العربية | نشط |

\`\`\`ts
export function greet(user: string): string {
  return \`مرحباً \${user}\`;
}
\`\`\`

> ملاحظة: المعالجة تتم محلياً بالكامل مع حماية ضد حقن الأكواد.`;

function renderInlineMarkdown(text: string): ReactNode[] {
  const tokenRegex = /(\*\*[^*]+\*\*|\*[^*]+\*|`[^`]+`|\[[^\]]+\]\((https?:\/\/[^)]+)\))/g;
  const parts: ReactNode[] = [];
  let lastIndex = 0;
  let idx = 0;

  for (const match of text.matchAll(tokenRegex)) {
    const start = match.index ?? 0;
    if (start > lastIndex) {
      parts.push(text.slice(lastIndex, start));
    }
    const token = match[0];
    if (token.startsWith('**')) {
      parts.push(<strong key={idx++} className="font-bold text-[#0F172A]">{token.slice(2, -2)}</strong>);
    } else if (token.startsWith('*')) {
      parts.push(<em key={idx++} className="italic">{token.slice(1, -1)}</em>);
    } else if (token.startsWith('`')) {
      parts.push(
        <code
          key={idx++}
          dir="ltr"
          className="px-1.5 py-0.5 rounded bg-[#E2E8F0] text-[#0F172A] font-mono text-xs"
        >
          {token.slice(1, -1)}
        </code>
      );
    } else if (token.startsWith('[')) {
      const linkMatch = token.match(/^\[([^\]]+)\]\((https?:\/\/[^)]+)\)$/);
      if (linkMatch) {
        parts.push(
          <a
            key={idx++}
            href={linkMatch[2]}
            target="_blank"
            rel="noopener noreferrer"
            className="text-[#2563EB] underline hover:text-[#1D4ED8]"
          >
            {linkMatch[1]}
          </a>
        );
      } else {
        parts.push(token);
      }
    }
    lastIndex = start + token.length;
  }

  if (lastIndex < text.length) {
    parts.push(text.slice(lastIndex));
  }
  return parts;
}

export function MarkdownStudioTool({ onSaveResult }: ToolProps) {
  const [markdown, setMarkdown] = useState(SAMPLE_MD);

  const stats = useMemo(() => {
    const words = markdown.trim() ? markdown.trim().split(/\s+/).length : 0;
    const readMin = Math.max(1, Math.ceil(words / 180));
    return { words, chars: markdown.length, readMin };
  }, [markdown]);

  const renderedBlocks = useMemo(() => {
    const lines = markdown.split('\n');
    const blocks: ReactNode[] = [];
    let i = 0;

    while (i < lines.length) {
      const line = lines[i];

      if (line.startsWith('```')) {
        const codeLines: string[] = [];
        i++;
        while (i < lines.length && !lines[i].startsWith('```')) {
          codeLines.push(lines[i]);
          i++;
        }
        blocks.push(
          <pre
            key={`code-${i}`}
            dir="ltr"
            className="bg-[#0B0F19] text-[#E2E8F0] font-mono text-xs p-4 rounded-xl overflow-x-auto my-3"
          >
            <code>{codeLines.join('\n')}</code>
          </pre>
        );
        i++;
        continue;
      }

      if (line.trim().startsWith('|') && i + 1 < lines.length && lines[i + 1].includes('---')) {
        const parseRow = (r: string) =>
          r
            .trim()
            .replace(/^\|/, '')
            .replace(/\|$/, '')
            .split('|')
            .map((c) => c.trim());
        const headers = parseRow(line);
        i += 2;
        const rows: string[][] = [];
        while (i < lines.length && lines[i].trim().startsWith('|')) {
          rows.push(parseRow(lines[i]));
          i++;
        }
        blocks.push(
          <div key={`tbl-${i}`} className="my-4 overflow-x-auto rounded-xl border border-[#CBD5E1]">
            <table className="w-full text-right text-xs sm:text-sm border-collapse">
              <thead className="bg-[#F1F5F9]">
                <tr>
                  {headers.map((h, hi) => (
                    <th key={hi} className="px-3.5 py-2.5 font-semibold text-[#0F172A] border-b border-[#CBD5E1]">
                      {renderInlineMarkdown(h)}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0] bg-white">
                {rows.map((r, ri) => (
                  <tr key={ri}>
                    {r.map((cell, ci) => (
                      <td key={ci} className="px-3.5 py-2 text-[#334155]">
                        {renderInlineMarkdown(cell)}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        );
        continue;
      }

      if (line.trim() === '---') {
        blocks.push(<hr key={i} className="my-4 border-[#CBD5E1]" />);
      } else if (line.startsWith('### ')) {
        blocks.push(
          <h3 key={i} className="font-display text-base font-bold text-[#0F172A] mt-4 mb-1.5">
            {renderInlineMarkdown(line.slice(4))}
          </h3>
        );
      } else if (line.startsWith('## ')) {
        blocks.push(
          <h2 key={i} className="font-display text-lg font-bold text-[#0F172A] mt-4 mb-2">
            {renderInlineMarkdown(line.slice(3))}
          </h2>
        );
      } else if (line.startsWith('# ')) {
        blocks.push(
          <h1 key={i} className="font-display text-2xl font-bold text-[#0F172A] mt-2 mb-3">
            {renderInlineMarkdown(line.slice(2))}
          </h1>
        );
      } else if (line.startsWith('> ')) {
        blocks.push(
          <blockquote
            key={i}
            className="bg-white border border-[#E2E8F0] rounded-lg px-4 py-3 text-sm text-[#334155] my-3"
          >
            {renderInlineMarkdown(line.slice(2))}
          </blockquote>
        );
      } else if (line.startsWith('- [x] ') || line.startsWith('- [ ] ')) {
        const items: { done: boolean; text: string }[] = [];
        while (
          i < lines.length &&
          (lines[i].startsWith('- [x] ') || lines[i].startsWith('- [ ] '))
        ) {
          items.push({
            done: lines[i].startsWith('- [x] '),
            text: lines[i].slice(6),
          });
          i++;
        }
        blocks.push(
          <ul key={`chk-${i}`} className="space-y-1.5 my-3 text-sm text-[#334155]">
            {items.map((it, idx) => (
              <li key={idx} className="flex items-center gap-2">
                <input type="checkbox" readOnly checked={it.done} className="accent-[#2563EB]" />
                <span className={it.done ? 'line-through text-[#64748B]' : ''}>
                  {renderInlineMarkdown(it.text)}
                </span>
              </li>
            ))}
          </ul>
        );
        continue;
      } else if (line.startsWith('- ')) {
        const listItems: string[] = [];
        while (i < lines.length && lines[i].startsWith('- ')) {
          listItems.push(lines[i].slice(2));
          i++;
        }
        blocks.push(
          <ul key={`ul-${i}`} className="list-disc pr-5 space-y-1.5 text-sm text-[#334155] my-2">
            {listItems.map((item, idx) => (
              <li key={idx}>{renderInlineMarkdown(item)}</li>
            ))}
          </ul>
        );
        continue;
      } else if (line.trim() !== '') {
        blocks.push(
          <p key={i} className="text-sm text-[#334155] leading-relaxed my-2">
            {renderInlineMarkdown(line)}
          </p>
        );
      }
      i++;
    }

    return blocks;
  }, [markdown]);

  const insertSnippet = (snippet: string) => {
    setMarkdown((prev) => `${prev}\n${snippet}`);
  };

  const downloadFile = (ext: 'md' | 'txt') => {
    const blob = new Blob([markdown], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `midar-document.${ext}`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[#E4E7EC]">
        <div className="flex flex-wrap items-center gap-1.5">
          {[
            { label: 'عنوان H2', snip: '## عنوان فرعي' },
            { label: 'نص عريض', snip: '**نص بارز**' },
            { label: 'قائمة مهام', snip: '- [ ] مهمة جديدة' },
            { label: 'جدول', snip: '| العمود 1 | العمود 2 |\n| --- | --- |\n| قيمة | قيمة |' },
            { label: 'كود', snip: '```ts\nconsole.log("Midar");\n```' },
          ].map((btn) => (
            <button
              key={btn.label}
              type="button"
              onClick={() => insertSnippet(btn.snip)}
              className="px-2.5 py-1.5 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] hover:bg-white text-xs font-medium text-[#334155]"
            >
              + {btn.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2 text-xs">
          <span className="font-mono tabular-nums text-[#64748B]">
            {stats.words} كلمة · {stats.readMin} د
          </span>
          <button
            type="button"
            onClick={() => onSaveResult('وثيقة Markdown', markdown)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#CBD5E1] bg-white hover:bg-[#F8FAFC] font-semibold text-[#0F172A]"
          >
            <BookmarkPlus className="w-3.5 h-3.5" />
            <span>حفظ</span>
          </button>
          <button
            type="button"
            onClick={() => downloadFile('md')}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0F172A] hover:bg-[#2563EB] font-semibold text-white transition-colors"
          >
            <Download className="w-3.5 h-3.5" />
            <span>تصدير .md</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <textarea
          value={markdown}
          onChange={(e) => setMarkdown(e.target.value)}
          className="w-full h-[420px] p-4 rounded-xl border border-[#CBD5E1] bg-white font-mono text-xs sm:text-sm leading-relaxed focus:outline-none focus:border-[#2563EB] resize-none"
        />
        <div className="w-full h-[420px] p-5 rounded-xl border border-[#E4E7EC] bg-[#F8FAFC] overflow-y-auto">
          {renderedBlocks}
        </div>
      </div>
    </div>
  );
}
