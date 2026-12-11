import { ArrowDown, ArrowRight, ShieldCheck, Sparkles } from 'lucide-react';

const KPI_CARDS = [
  {
    label: 'Actionable Encounters',
    value: '99,343',
    sub: 'Filtered from 101,766 raw stays (1999–2008)',
  },
  {
    label: 'Best ROC-AUC (Demo)',
    value: '0.6622',
    sub: 'Tuned Gradient Boosting · 500 KB static JSON',
  },
  {
    label: 'Best F1 Score (Kept)',
    value: '0.2757',
    sub: 'Tuned Random Forest · 58.4% recall @ 0.50',
  },
  {
    label: 'Held-Out Test Base Rate',
    value: '11.6%',
    sub: '2,341 readmitted <30d across 20,124 encounters',
  },
];

const PIPELINE_STAGES = [
  {
    step: '01',
    title: 'Raw Clinical Records',
    stat: '101,766 × 50',
    detail: 'UCI Diabetes 130-US Hospitals claims data.',
  },
  {
    step: '02',
    title: 'Actionable Filter',
    stat: '99,343 × 46',
    detail: 'Drop terminal discharges (death/hospice); LOS 1–14 days.',
  },
  {
    step: '03',
    title: 'Patient-Level Split',
    stat: '79,219 / 20,124',
    detail: 'Grouped by patient_nbr; zero patient overlap verified.',
  },
  {
    step: '04',
    title: 'Grouped 5-Fold CV',
    stat: '37 Features → 98',
    detail: 'StratifiedGroupKFold + train-only ColumnTransformer.',
  },
];

export function HeroOverview() {
  return (
    <section id="overview" className="mx-auto max-w-6xl px-5 pt-14 pb-16 sm:px-8 sm:pt-20 sm:pb-20">
      <div className="max-w-3xl">
        <div
          className="mb-5 inline-flex items-center gap-2 rounded-full border px-3.5 py-1 text-xs font-medium"
          style={{
            borderColor: 'var(--border-strong)',
            backgroundColor: 'var(--accent-soft)',
            color: 'var(--accent-text)',
          }}
        >
          <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
          <span>End-to-End Clinical ML Portfolio · Zero-Backend Browser Inference</span>
        </div>

        <h1 className="text-3xl font-extrabold tracking-tight sm:text-5xl sm:leading-[1.12]">
          Predicting 30-Day Hospital Readmission at Discharge
        </h1>

        <p
          className="mt-5 text-base leading-relaxed sm:text-lg"
          style={{ color: 'var(--text-secondary)' }}
        >
          A leakage-free binary classification study on{' '}
          <strong style={{ color: 'var(--text-primary)' }}>99,343 actionable diabetic encounters</strong>.
          Designed as a discharge-screening signal to help care teams prioritize follow-up calls
          and medication reviews—with every preprocessing transform, patient-level split, and
          honest limitation documented.
        </p>

        <div className="mt-8 flex flex-wrap items-center gap-3.5">
          <a
            href="#demo"
            className="inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold transition-transform active:scale-[0.99]"
            style={{
              backgroundColor: 'var(--accent)',
              color: '#020617',
            }}
          >
            <span>Try Live Screening Demo</span>
            <ArrowDown className="h-4 w-4" aria-hidden="true" />
          </a>
          <a
            href="#notebooks"
            className="inline-flex items-center gap-2 rounded-xl border px-5 py-2.5 text-sm font-semibold transition-colors"
            style={{
              borderColor: 'var(--border-strong)',
              backgroundColor: 'var(--bg-surface)',
              color: 'var(--text-primary)',
            }}
          >
            <span>Browse 11 Notebooks</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </a>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {KPI_CARDS.map((card) => (
          <div
            key={card.label}
            className="rounded-2xl border p-5"
            style={{
              borderColor: 'var(--border-subtle)',
              backgroundColor: 'var(--bg-surface)',
            }}
          >
            <div className="text-xs font-medium uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
              {card.label}
            </div>
            <div className="mt-2 font-mono text-2xl font-bold sm:text-3xl" style={{ color: 'var(--text-primary)' }}>
              {card.value}
            </div>
            <div className="mt-1.5 text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
              {card.sub}
            </div>
          </div>
        ))}
      </div>

      {/* Pipeline & Leakage Prevention Flow */}
      <div
        className="mt-10 rounded-2xl border p-6 sm:p-8"
        style={{
          borderColor: 'var(--border-subtle)',
          backgroundColor: 'var(--bg-surface)',
        }}
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <ShieldCheck className="h-5 w-5" style={{ color: 'var(--accent)' }} aria-hidden="true" />
            <h2 className="text-base font-bold sm:text-lg">
              Leakage-Free Data Pipeline
            </h2>
          </div>
          <span className="font-mono text-xs" style={{ color: 'var(--text-muted)' }}>
            Patient-level split · StratifiedGroupKFold(5)
          </span>
        </div>

        <div className="mt-6 grid gap-4 md:grid-cols-4">
          {PIPELINE_STAGES.map((stage) => (
            <div
              key={stage.step}
              className="rounded-xl border p-4"
              style={{
                borderColor: 'var(--border-subtle)',
                backgroundColor: 'var(--bg-surface-alt)',
              }}
            >
              <div className="flex items-center justify-between">
                <span className="font-mono text-xs font-semibold" style={{ color: 'var(--accent)' }}>
                  STAGE {stage.step}
                </span>
                <span className="font-mono text-xs" style={{ color: 'var(--text-muted)' }}>
                  {stage.stat}
                </span>
              </div>
              <div className="mt-2 text-sm font-semibold">{stage.title}</div>
              <p className="mt-1 text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                {stage.detail}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
