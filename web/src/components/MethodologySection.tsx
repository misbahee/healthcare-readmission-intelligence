import { AlertTriangle, BookOpen, Scale, ShieldAlert } from 'lucide-react';

const IMBALANCE_ROWS = [
  { model: 'Logistic Regression, Decision Tree, Random Forest', mechanism: "class_weight='balanced'" },
  { model: 'AdaBoost', mechanism: "class_weight='balanced' on base DecisionTree" },
  { model: 'Gradient Boosting', mechanism: "compute_sample_weight('balanced') at fit" },
  { model: 'XGBoost', mechanism: 'scale_pos_weight = n_neg / n_pos' },
];

const LIMITATIONS = [
  {
    title: 'Post-discharge factors are absent',
    detail:
      'Claims data lacks home support, medication affordability, and follow-up attendance—the strongest drivers of 30-day readmission.',
  },
  {
    title: '1999–2008 US clinical data',
    detail:
      'Care pathways, ICD coding practices, and hospital readmission policies have evolved significantly since collection.',
  },
  {
    title: 'No calibration or fairness audit yet',
    detail:
      'Predicted probabilities have not been calibrated against observed rates or audited for recall parity across race, age, or payer.',
  },
  {
    title: 'Fixed 0.50 default threshold',
    detail:
      'Deployed screening should tune the threshold to discharge pharmacist capacity or rank patients by risk rather than relying on 0.50.',
  },
];

export function MethodologySection() {
  return (
    <section
      id="methodology"
      className="mx-auto max-w-6xl px-5 py-16 sm:px-8 sm:py-20"
    >
      <div className="max-w-2xl">
        <div
          className="mb-2 inline-flex items-center gap-2 font-mono text-xs font-semibold uppercase tracking-wider"
          style={{ color: 'var(--accent)' }}
        >
          <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Methodology & Honest Limitations</span>
        </div>
        <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">
          How Leakage Was Prevented & Where the Ceiling Lies
        </h2>
      </div>

      <div className="mt-8 grid gap-8 lg:grid-cols-2">
        {/* Leakage & Class Imbalance */}
        <div
          className="rounded-2xl border p-6"
          style={{
            borderColor: 'var(--border-subtle)',
            backgroundColor: 'var(--bg-surface)',
          }}
        >
          <div className="flex items-center gap-2">
            <Scale className="h-5 w-5" style={{ color: 'var(--accent)' }} aria-hidden="true" />
            <h3 className="text-base font-bold">Handling 11.3% Class Imbalance</h3>
          </div>
          <p className="mt-2 text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
            No synthetic resampling (SMOTE) was used—weighting keeps the pipeline clean and avoids fabricating clinical encounters.
          </p>

          <div className="mt-4 space-y-2.5">
            {IMBALANCE_ROWS.map((row) => (
              <div
                key={row.model}
                className="flex flex-col justify-between gap-1 rounded-xl border p-3 sm:flex-row sm:items-center"
                style={{
                  borderColor: 'var(--border-subtle)',
                  backgroundColor: 'var(--bg-surface-alt)',
                }}
              >
                <span className="text-xs font-semibold">{row.model}</span>
                <code className="font-mono text-[11px]" style={{ color: 'var(--accent-text)' }}>
                  {row.mechanism}
                </code>
              </div>
            ))}
          </div>
        </div>

        {/* Honest Limitations */}
        <div
          className="rounded-2xl border p-6"
          style={{
            borderColor: 'var(--border-subtle)',
            backgroundColor: 'var(--bg-surface)',
          }}
        >
          <div className="flex items-center gap-2">
            <ShieldAlert className="h-5 w-5" style={{ color: 'var(--amber)' }} aria-hidden="true" />
            <h3 className="text-base font-bold">Known Limitations & Next Steps</h3>
          </div>
          <p className="mt-2 text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
            58% recall at 18% precision is a useful screening signal against an 11.6% base rate, not a solved clinical problem.
          </p>

          <div className="mt-4 grid gap-3">
            {LIMITATIONS.map((lim) => (
              <div
                key={lim.title}
                className="flex items-start gap-2.5 rounded-xl border p-3"
                style={{
                  borderColor: 'var(--border-subtle)',
                  backgroundColor: 'var(--bg-surface-alt)',
                }}
              >
                <AlertTriangle
                  className="mt-0.5 h-3.5 w-3.5 shrink-0"
                  style={{ color: 'var(--amber)' }}
                  aria-hidden="true"
                />
                <div>
                  <div className="text-xs font-semibold">{lim.title}</div>
                  <p className="mt-0.5 text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                    {lim.detail}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
