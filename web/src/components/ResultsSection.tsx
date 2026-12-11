import { useMemo, useState } from 'react';
import { ArrowUpDown, BarChart3, Info } from 'lucide-react';
import type { EvaluationArtifact, LeaderboardRow } from '../types/data';

interface ResultsSectionProps {
  evaluation: EvaluationArtifact;
}

type SortKey = 'model' | 'roc_auc' | 'f1' | 'recall' | 'precision';

const CURVE_COLORS: Record<string, string> = {
  'Gradient Boosting (tuned)': '#2dd4bf',
  'Random Forest (tuned)': '#60a5fa',
  'XGBoost (tuned)': '#fbbf24',
  'AdaBoost (tuned)': '#f472b6',
};

const collator = new Intl.Collator(undefined, { numeric: true, sensitivity: 'base' });

export function ResultsSection({ evaluation }: ResultsSectionProps) {
  const [sortKey, setSortKey] = useState<SortKey>('roc_auc');
  const [sortDir, setSortDir] = useState<'ascending' | 'descending'>('descending');
  const [activeCurve, setActiveCurve] = useState<string | null>(null);

  const sortedRows = useMemo(() => {
    const rows = [...evaluation.leaderboard];
    const factor = sortDir === 'ascending' ? 1 : -1;
    rows.sort((a, b) => {
      if (sortKey === 'model') {
        return factor * collator.compare(a.model, b.model);
      }
      return factor * (a[sortKey] - b[sortKey]);
    });
    return rows;
  }, [evaluation.leaderboard, sortKey, sortDir]);

  const handleSort = (key: SortKey) => {
    if (sortKey === key) {
      setSortDir((d) => (d === 'ascending' ? 'descending' : 'ascending'));
    } else {
      setSortKey(key);
      setSortDir(key === 'model' ? 'ascending' : 'descending');
    }
  };

  const maxImportance = evaluation.top_features[0]?.importance ?? 0.2;

  return (
    <section
      id="results"
      className="mx-auto max-w-6xl px-5 py-16 sm:px-8 sm:py-20"
    >
      <div className="max-w-2xl">
        <div
          className="mb-2 inline-flex items-center gap-2 font-mono text-xs font-semibold uppercase tracking-wider"
          style={{ color: 'var(--accent)' }}
        >
          <BarChart3 className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Model Evaluation · Held-Out Test Set</span>
        </div>
        <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">
          7-Model Leaderboard & Signal Analysis
        </h2>
        <p className="mt-2 text-sm sm:text-base" style={{ color: 'var(--text-secondary)' }}>
          All models evaluated on the same{' '}
          <strong style={{ color: 'var(--text-primary)' }}>
            {evaluation.test_encounters.toLocaleString()}
          </strong>{' '}
          held-out encounters at the default 0.50 threshold. The four ensembles sit within 0.007 F1—effectively a tie, with Gradient Boosting leading on ROC-AUC and Random Forest leading on F1.
        </p>
      </div>

      {/* Sortable Leaderboard Table */}
      <div
        className="mt-8 rounded-2xl border p-5 sm:p-6"
        style={{
          borderColor: 'var(--border-subtle)',
          backgroundColor: 'var(--bg-surface)',
        }}
      >
        <div
          role="region"
          aria-labelledby="leaderboard-caption"
          tabIndex={0}
          className="overflow-x-auto"
        >
          <table className="w-full min-w-[600px] border-collapse text-left text-sm">
            <caption
              id="leaderboard-caption"
              className="mb-3 text-left text-xs font-medium"
              style={{ color: 'var(--text-muted)' }}
            >
              Held-out test performance ({evaluation.test_positives.toLocaleString()} positives,{' '}
              {(evaluation.test_base_rate * 100).toFixed(1)}% base rate). Click headers to sort.
            </caption>
            <thead>
              <tr className="border-b" style={{ borderColor: 'var(--border-strong)' }}>
                <SortableHeader
                  label="Model"
                  column="model"
                  activeKey={sortKey}
                  direction={sortDir}
                  onSort={handleSort}
                />
                <SortableHeader
                  label="ROC-AUC"
                  column="roc_auc"
                  activeKey={sortKey}
                  direction={sortDir}
                  onSort={handleSort}
                  alignRight
                />
                <SortableHeader
                  label="F1 (Class 1)"
                  column="f1"
                  activeKey={sortKey}
                  direction={sortDir}
                  onSort={handleSort}
                  alignRight
                />
                <SortableHeader
                  label="Recall"
                  column="recall"
                  activeKey={sortKey}
                  direction={sortDir}
                  onSort={handleSort}
                  alignRight
                />
                <SortableHeader
                  label="Precision"
                  column="precision"
                  activeKey={sortKey}
                  direction={sortDir}
                  onSort={handleSort}
                  alignRight
                />
              </tr>
            </thead>
            <tbody>
              {sortedRows.map((row: LeaderboardRow) => (
                <tr
                  key={row.model}
                  className="border-b last:border-b-0"
                  style={{ borderColor: 'var(--border-subtle)' }}
                >
                  <td className="py-3 pr-4 font-medium">
                    <div className="flex flex-wrap items-center gap-2">
                      <span>{row.model}</span>
                      {row.badge && (
                        <span
                          className="rounded-full px-2 py-0.5 font-mono text-[10px] font-semibold"
                          style={{
                            backgroundColor: row.badge.includes('Best')
                              ? 'var(--accent-soft)'
                              : 'var(--bg-surface-alt)',
                            color: row.badge.includes('Best')
                              ? 'var(--accent-text)'
                              : 'var(--text-muted)',
                          }}
                        >
                          {row.badge}
                        </span>
                      )}
                    </div>
                  </td>
                  <td className="py-3 px-3 text-right font-mono">{row.roc_auc.toFixed(4)}</td>
                  <td className="py-3 px-3 text-right font-mono">{row.f1.toFixed(4)}</td>
                  <td className="py-3 px-3 text-right font-mono">{row.recall.toFixed(4)}</td>
                  <td className="py-3 pl-3 text-right font-mono">{row.precision.toFixed(4)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* ROC Curves + Feature Importances */}
      <div className="mt-8 grid gap-8 lg:grid-cols-2">
        {/* ROC Curve SVG */}
        <div
          className="rounded-2xl border p-6"
          style={{
            borderColor: 'var(--border-subtle)',
            backgroundColor: 'var(--bg-surface)',
          }}
        >
          <h3 className="text-base font-bold">ROC Curves (Saved Ensembles)</h3>
          <p className="mt-1 text-xs" style={{ color: 'var(--text-secondary)' }}>
            Hover or click a model in the legend to isolate its curve against random chance.
          </p>

          <div className="mt-4">
            <svg
              viewBox="0 0 320 260"
              className="w-full h-auto overflow-visible"
              role="img"
              aria-label="Receiver Operating Characteristic curves for the four tuned ensemble models"
            >
              {/* Grid lines */}
              {[0.25, 0.5, 0.75, 1.0].map((v) => {
                const x = 40 + v * 250;
                const y = 220 - v * 200;
                return (
                  <g key={v}>
                    <line
                      x1={x}
                      y1={20}
                      x2={x}
                      y2={220}
                      stroke="var(--border-subtle)"
                      strokeDasharray="3 3"
                    />
                    <line
                      x1={40}
                      y1={y}
                      x2={290}
                      y2={y}
                      stroke="var(--border-subtle)"
                      strokeDasharray="3 3"
                    />
                  </g>
                );
              })}

              {/* Axes */}
              <line x1={40} y1={220} x2={290} y2={220} stroke="var(--border-strong)" />
              <line x1={40} y1={20} x2={40} y2={220} stroke="var(--border-strong)" />

              {/* Chance diagonal */}
              <line
                x1={40}
                y1={220}
                x2={290}
                y2={20}
                stroke="var(--text-muted)"
                strokeDasharray="5 5"
                strokeWidth={1.2}
              />

              {/* Model curves */}
              {Object.entries(evaluation.roc_curves).map(([name, pts]) => {
                const d = pts
                  .map((p, idx) => {
                    const x = 40 + p.fpr * 250;
                    const y = 220 - p.tpr * 200;
                    return `${idx === 0 ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(1)}`;
                  })
                  .join(' ');
                const dimmed = activeCurve !== null && activeCurve !== name;
                return (
                  <path
                    key={name}
                    d={d}
                    fill="none"
                    stroke={CURVE_COLORS[name] ?? 'var(--accent)'}
                    strokeWidth={activeCurve === name ? 3 : 2}
                    opacity={dimmed ? 0.2 : 0.95}
                  />
                );
              })}

              {/* Axis Labels */}
              <text x={165} y={250} textAnchor="middle" fill="var(--text-muted)" fontSize={11}>
                False Positive Rate
              </text>
              <text
                x={14}
                y={120}
                textAnchor="middle"
                fill="var(--text-muted)"
                fontSize={11}
                transform="rotate(-90 14 120)"
              >
                True Positive Rate
              </text>
            </svg>
          </div>

          <div className="mt-3 flex flex-wrap gap-2">
            {Object.keys(evaluation.roc_curves).map((name) => {
              const selected = activeCurve === name;
              return (
                <button
                  key={name}
                  type="button"
                  onClick={() => setActiveCurve(selected ? null : name)}
                  className="inline-flex items-center gap-2 rounded-lg border px-2.5 py-1 text-xs font-medium cursor-pointer"
                  style={{
                    borderColor: selected ? 'var(--accent)' : 'var(--border-subtle)',
                    backgroundColor: selected ? 'var(--accent-soft)' : 'var(--bg-surface-alt)',
                    color: 'var(--text-primary)',
                  }}
                >
                  <span
                    className="h-2.5 w-2.5 rounded-full"
                    style={{ backgroundColor: CURVE_COLORS[name] ?? 'var(--accent)' }}
                  />
                  <span>{name.replace(' (tuned)', '')}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Top Feature Importances */}
        <div
          className="rounded-2xl border p-6"
          style={{
            borderColor: 'var(--border-subtle)',
            backgroundColor: 'var(--bg-surface)',
          }}
        >
          <h3 className="text-base font-bold">Top Feature Importances (Gradient Boosting)</h3>
          <p className="mt-1 text-xs" style={{ color: 'var(--text-secondary)' }}>
            Prior utilization dominates every ensemble—history beats diagnosis.
          </p>

          <div className="mt-5 space-y-2.5">
            {evaluation.top_features.slice(0, 10).map((item) => {
              const pct = (item.importance / maxImportance) * 100;
              return (
                <div key={item.feature}>
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-mono truncate" style={{ color: 'var(--text-primary)' }}>
                      {item.feature}
                    </span>
                    <span className="font-mono shrink-0" style={{ color: 'var(--text-muted)' }}>
                      {(item.importance * 100).toFixed(1)}%
                    </span>
                  </div>
                  <div
                    className="mt-1 h-2 w-full overflow-hidden rounded-full"
                    style={{ backgroundColor: 'var(--bg-surface-alt)' }}
                  >
                    <div
                      className="h-full rounded-full"
                      style={{
                        width: `${Math.max(3, pct)}%`,
                        backgroundColor: 'var(--accent)',
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>

          <div
            className="mt-5 flex items-start gap-2.5 rounded-xl border p-3.5 text-xs"
            style={{
              borderColor: 'var(--border-subtle)',
              backgroundColor: 'var(--amber-soft)',
              color: 'var(--text-primary)',
            }}
          >
            <Info className="mt-0.5 h-4 w-4 shrink-0" style={{ color: 'var(--amber)' }} aria-hidden="true" />
            <div>
              <strong>Domain intuition vs. data:</strong> The hand-built{' '}
              <span className="font-mono">A1C_clinical_response</span> feature contributed only{' '}
              <span className="font-mono">{(evaluation.a1c_combined_importance * 100).toFixed(2)}%</span>{' '}
              combined importance because 83% of encounters never measured A1C.
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

interface SortableHeaderProps {
  label: string;
  column: SortKey;
  activeKey: SortKey;
  direction: 'ascending' | 'descending';
  onSort: (col: SortKey) => void;
  alignRight?: boolean;
}

function SortableHeader({
  label,
  column,
  activeKey,
  direction,
  onSort,
  alignRight,
}: SortableHeaderProps) {
  const isActive = activeKey === column;
  return (
    <th
      scope="col"
      aria-sort={isActive ? direction : undefined}
      className={alignRight ? 'text-right' : 'text-left'}
    >
      <button
        type="button"
        onClick={() => onSort(column)}
        aria-description="Sortable"
        className={`inline-flex items-center gap-1.5 py-2.5 px-3 text-xs font-semibold uppercase tracking-wider cursor-pointer ${
          alignRight ? 'justify-end' : 'justify-start'
        }`}
        style={{ color: isActive ? 'var(--accent-text)' : 'var(--text-muted)' }}
      >
        <span>{label}</span>
        <ArrowUpDown className="h-3.5 w-3.5" aria-hidden="true" />
      </button>
    </th>
  );
}
