import { useState } from 'react';
import { ChevronDown, ChevronRight, Code2, FileCode2, Image as ImageIcon } from 'lucide-react';
import type { NotebookCell, NotebookDoc } from '../types/data';

interface NotebookExplorerProps {
  notebooks: NotebookDoc[];
}

export function NotebookExplorer({ notebooks }: NotebookExplorerProps) {
  const [selectedId, setSelectedId] = useState<string>(notebooks[0]?.id ?? '');
  const [expandedCode, setExpandedCode] = useState<Record<string, boolean>>({});

  const activeNotebook = notebooks.find((n) => n.id === selectedId) ?? notebooks[0];

  const toggleCode = (key: string) => {
    setExpandedCode((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  if (!activeNotebook) return null;

  return (
    <section
      id="notebooks"
      className="mx-auto max-w-6xl px-5 py-16 sm:px-8 sm:py-20"
    >
      <div className="max-w-2xl">
        <div
          className="mb-2 inline-flex items-center gap-2 font-mono text-xs font-semibold uppercase tracking-wider"
          style={{ color: 'var(--accent)' }}
        >
          <FileCode2 className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Research Notebooks (01 → 13)</span>
        </div>
        <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">
          Inline Notebook Explorer
        </h2>
        <p className="mt-2 text-sm sm:text-base" style={{ color: 'var(--text-secondary)' }}>
          Explore all 11 notebooks in sequence—markdown narrative, extracted matplotlib/seaborn figures, and collapsible Python cells.
        </p>
      </div>

      <div className="mt-8 grid gap-6 lg:grid-cols-12">
        {/* Chapter Sidebar */}
        <aside
          aria-label="Notebook chapters"
          className="rounded-2xl border p-3 lg:col-span-4 lg:self-start lg:sticky lg:top-20"
          style={{
            borderColor: 'var(--border-subtle)',
            backgroundColor: 'var(--bg-surface)',
          }}
        >
          <div className="px-2.5 py-2 text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
            Pipeline Sequence
          </div>
          <ul className="space-y-1 list-none p-0 m-0">
            {notebooks.map((nb) => {
              const active = nb.id === activeNotebook.id;
              return (
                <li key={nb.id}>
                  <button
                    type="button"
                    onClick={() => setSelectedId(nb.id)}
                    aria-current={active ? 'true' : undefined}
                    className="flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2.5 text-left text-xs font-medium transition-colors cursor-pointer"
                    style={{
                      backgroundColor: active ? 'var(--accent-soft)' : 'transparent',
                      color: active ? 'var(--accent-text)' : 'var(--text-primary)',
                    }}
                  >
                    <span className="flex items-center gap-2.5 truncate">
                      <span className="font-mono text-[11px] opacity-75">{nb.number}</span>
                      <span className="truncate">{nb.title}</span>
                    </span>
                    {nb.chart_count > 0 && (
                      <span
                        className="inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 font-mono text-[10px]"
                        style={{
                          backgroundColor: 'var(--bg-surface-alt)',
                          color: 'var(--text-muted)',
                        }}
                      >
                        <ImageIcon className="h-2.5 w-2.5" aria-hidden="true" />
                        {nb.chart_count}
                      </span>
                    )}
                  </button>
                </li>
              );
            })}
          </ul>
        </aside>

        {/* Notebook Content */}
        <div
          className="rounded-2xl border p-6 sm:p-8 lg:col-span-8"
          style={{
            borderColor: 'var(--border-subtle)',
            backgroundColor: 'var(--bg-surface)',
          }}
        >
          <div className="flex flex-wrap items-center justify-between gap-2 border-b pb-4" style={{ borderColor: 'var(--border-subtle)' }}>
            <div>
              <span className="font-mono text-xs" style={{ color: 'var(--accent)' }}>
                {activeNotebook.filename}
              </span>
              <h3 className="mt-0.5 text-xl font-bold">
                {activeNotebook.number}. {activeNotebook.title}
              </h3>
            </div>
            <span className="font-mono text-xs" style={{ color: 'var(--text-muted)' }}>
              {activeNotebook.cell_count} cells · {activeNotebook.chart_count} charts
            </span>
          </div>

          <div className="mt-6 space-y-5">
            {activeNotebook.cells.map((cell, idx) => (
              <NotebookCellView
                key={`${activeNotebook.id}-${idx}`}
                cell={cell}
                isCodeOpen={Boolean(expandedCode[`${activeNotebook.id}-${idx}`])}
                onToggleCode={() => toggleCode(`${activeNotebook.id}-${idx}`)}
              />
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

interface NotebookCellViewProps {
  cell: NotebookCell;
  isCodeOpen: boolean;
  onToggleCode: () => void;
}

function NotebookCellView({ cell, isCodeOpen, onToggleCode }: NotebookCellViewProps) {
  if (cell.type === 'markdown') {
    return <MarkdownBlock content={cell.content} />;
  }

  const lineCount = cell.content.split('\n').length;

  return (
    <div
      className="rounded-xl border overflow-hidden"
      style={{
        borderColor: 'var(--border-subtle)',
        backgroundColor: 'var(--bg-surface-alt)',
      }}
    >
      <button
        type="button"
        onClick={onToggleCode}
        aria-expanded={isCodeOpen}
        className="flex w-full items-center justify-between gap-2 px-4 py-2.5 text-left text-xs font-mono cursor-pointer"
        style={{ color: 'var(--text-secondary)' }}
      >
        <span className="inline-flex items-center gap-2">
          <Code2 className="h-3.5 w-3.5" style={{ color: 'var(--accent)' }} aria-hidden="true" />
          <span>Python cell · {lineCount} lines</span>
        </span>
        <span className="inline-flex items-center gap-1">
          <span>{isCodeOpen ? 'Hide' : 'Show'}</span>
          {isCodeOpen ? (
            <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
          ) : (
            <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
          )}
        </span>
      </button>

      {isCodeOpen && (
        <pre
          className="overflow-x-auto border-t p-4 text-xs leading-relaxed m-0"
          style={{
            borderColor: 'var(--border-subtle)',
            backgroundColor: 'var(--bg-page)',
            color: 'var(--text-primary)',
          }}
        >
          <code>{cell.content}</code>
        </pre>
      )}

      {cell.text_output && (
        <pre
          className="overflow-x-auto border-t px-4 py-3 text-[11px] leading-relaxed m-0"
          style={{
            borderColor: 'var(--border-subtle)',
            color: 'var(--text-secondary)',
          }}
        >
          <code>{cell.text_output}</code>
        </pre>
      )}

      {cell.images && cell.images.length > 0 && (
        <div
          className="border-t p-4 space-y-4"
          style={{ borderColor: 'var(--border-subtle)', backgroundColor: '#ffffff' }}
        >
          {cell.images.map((src) => (
            <img
              key={src}
              src={src}
              alt="Notebook output chart"
              loading="lazy"
              className="mx-auto max-w-full rounded-lg"
            />
          ))}
        </div>
      )}
    </div>
  );
}

function MarkdownBlock({ content }: { content: string }) {
  const lines = content.split('\n');
  return (
    <div className="space-y-2 text-sm leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
      {lines.map((line, i) => {
        const trimmed = line.trim();
        if (!trimmed) return null;
        if (trimmed.startsWith('### ')) {
          return (
            <h4 key={i} className="pt-2 text-sm font-bold" style={{ color: 'var(--text-primary)' }}>
              {trimmed.slice(4)}
            </h4>
          );
        }
        if (trimmed.startsWith('## ')) {
          return (
            <h3 key={i} className="pt-3 text-base font-bold" style={{ color: 'var(--text-primary)' }}>
              {trimmed.slice(3)}
            </h3>
          );
        }
        if (trimmed.startsWith('# ')) {
          return (
            <h2 key={i} className="pt-3 text-lg font-bold" style={{ color: 'var(--text-primary)' }}>
              {trimmed.slice(2)}
            </h2>
          );
        }
        if (trimmed.startsWith('- ') || trimmed.startsWith('* ')) {
          return (
            <div key={i} className="flex gap-2 pl-2">
              <span style={{ color: 'var(--accent)' }}>•</span>
              <span>{renderInlineMarkdown(trimmed.slice(2))}</span>
            </div>
          );
        }
        if (trimmed === '---') {
          return <hr key={i} className="my-2 border-t" style={{ borderColor: 'var(--border-subtle)' }} />;
        }
        return <p key={i}>{renderInlineMarkdown(trimmed)}</p>;
      })}
    </div>
  );
}

function renderInlineMarkdown(text: string) {
  const parts = text.split(/(`[^`]+`|\*\*[^*]+\*\*)/g);
  return parts.map((part, idx) => {
    if (part.startsWith('`') && part.endsWith('`')) {
      return (
        <code
          key={idx}
          className="rounded px-1.5 py-0.5 font-mono text-xs"
          style={{ backgroundColor: 'var(--bg-surface-alt)', color: 'var(--accent-text)' }}
        >
          {part.slice(1, -1)}
        </code>
      );
    }
    if (part.startsWith('**') && part.endsWith('**')) {
      return (
        <strong key={idx} style={{ color: 'var(--text-primary)' }}>
          {part.slice(2, -2)}
        </strong>
      );
    }
    return part;
  });
}
