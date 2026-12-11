import { useMemo, useState } from 'react';
import { ChevronDown, ChevronUp, Cpu, SlidersHorizontal } from 'lucide-react';
import {
  computeThresholdMetrics,
  predictReadmissionProbability,
} from '../lib/gbInference';
import type {
  EncounterFeatures,
  EvaluationArtifact,
  GbModelArtifact,
} from '../types/data';

interface ScreeningDemoProps {
  model: GbModelArtifact;
  evaluation: EvaluationArtifact;
}

const AGE_BRACKETS = [
  { value: 1, label: '[0–10)' },
  { value: 2, label: '[10–20)' },
  { value: 3, label: '[20–30)' },
  { value: 4, label: '[30–40)' },
  { value: 5, label: '[40–50)' },
  { value: 6, label: '[50–60)' },
  { value: 7, label: '[60–70)' },
  { value: 8, label: '[70–80)' },
  { value: 9, label: '[80–90)' },
  { value: 10, label: '[90–100)' },
];

const TOP_DRIVER_COLUMNS = new Set([
  'number_inpatient',
  'number_emergency',
  'number_outpatient',
  'discharge_disposition_id',
  'time_in_hospital',
  'num_medications',
  'num_diagnoses',
  'num_lab_procedures',
  'age',
  'diag_1_group',
  'total_prior_visits',
  'high_utilizer',
]);

export function ScreeningDemo({ model, evaluation }: ScreeningDemoProps) {
  const [selectedPresetId, setSelectedPresetId] = useState<string>(
    model.presets[0]?.id ?? 'low-risk'
  );
  const [features, setFeatures] = useState<EncounterFeatures>(
    () => ({ ...(model.presets[0]?.features ?? {}) })
  );
  const [threshold, setThreshold] = useState<number>(0.5);
  const [showAllFeatures, setShowAllFeatures] = useState<boolean>(false);

  const categoryMap = useMemo(() => {
    const map = new Map<string, string[]>();
    for (const spec of model.one_hot) {
      map.set(spec.column, spec.all_categories);
    }
    return map;
  }, [model]);

  const probability = useMemo(
    () => predictReadmissionProbability(features, model),
    [features, model]
  );

  const confusion = useMemo(
    () => computeThresholdMetrics(evaluation.threshold_bins, threshold),
    [evaluation.threshold_bins, threshold]
  );

  const totalPriorVisits =
    Number(features.number_inpatient ?? 0) +
    Number(features.number_emergency ?? 0) +
    Number(features.number_outpatient ?? 0);
  const isHighUtilizer = totalPriorVisits >= model.high_utilizer_threshold;
  const isFlagged = probability >= threshold;

  const applyPreset = (presetId: string) => {
    const preset = model.presets.find((p) => p.id === presetId);
    if (!preset) return;
    setSelectedPresetId(presetId);
    setFeatures({ ...preset.features });
  };

  const updateFeature = (key: string, value: string | number) => {
    setSelectedPresetId('custom');
    setFeatures((prev) => ({ ...prev, [key]: value }));
  };

  const remainingCategoricalSpecs = model.one_hot.filter(
    (s) => !TOP_DRIVER_COLUMNS.has(s.column)
  );

  return (
    <section
      id="demo"
      className="mx-auto max-w-6xl px-5 py-16 sm:px-8 sm:py-20"
    >
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="max-w-2xl">
          <div
            className="mb-2 inline-flex items-center gap-2 font-mono text-xs font-semibold uppercase tracking-wider"
            style={{ color: 'var(--accent)' }}
          >
            <Cpu className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Interactive Screening Demo</span>
          </div>
          <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">
            Test an Encounter in Real Time
          </h2>
          <p className="mt-2 text-sm sm:text-base" style={{ color: 'var(--text-secondary)' }}>
            Runs the exact <span className="font-mono text-xs">tuned_gb_pipeline</span>{' '}
            (200 decision trees + StandardScaler + OneHotEncoder) directly in your browser.
          </p>
        </div>
      </div>

      {/* Presets */}
      <div className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {model.presets.map((preset) => {
          const active = selectedPresetId === preset.id;
          return (
            <button
              key={preset.id}
              type="button"
              onClick={() => applyPreset(preset.id)}
              className="rounded-xl border p-4 text-left transition-colors cursor-pointer"
              style={{
                borderColor: active ? 'var(--accent)' : 'var(--border-subtle)',
                backgroundColor: active ? 'var(--accent-soft)' : 'var(--bg-surface)',
              }}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>
                  {preset.label}
                </span>
                <span
                  className="font-mono text-xs font-semibold"
                  style={{ color: active ? 'var(--accent-text)' : 'var(--text-muted)' }}
                >
                  {(preset.expected_gb_prob * 100).toFixed(0)}%
                </span>
              </div>
              <p className="mt-1.5 text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                {preset.description}
              </p>
            </button>
          );
        })}
      </div>

      <div className="mt-8 grid gap-8 lg:grid-cols-12">
        {/* Left: Top Driver Controls */}
        <div
          className="rounded-2xl border p-6 lg:col-span-7"
          style={{
            borderColor: 'var(--border-subtle)',
            backgroundColor: 'var(--bg-surface)',
          }}
        >
          <div className="flex flex-wrap items-center justify-between gap-3 border-b pb-4" style={{ borderColor: 'var(--border-subtle)' }}>
            <div className="flex items-center gap-2">
              <SlidersHorizontal className="h-4 w-4" style={{ color: 'var(--accent)' }} aria-hidden="true" />
              <h3 className="text-base font-bold">Encounter Features</h3>
            </div>
            <div className="flex items-center gap-2">
              <span className="font-mono text-xs" style={{ color: 'var(--text-muted)' }}>
                total_prior_visits: {totalPriorVisits}
              </span>
              {isHighUtilizer && (
                <span
                  className="rounded-full px-2.5 py-0.5 font-mono text-[11px] font-semibold"
                  style={{ backgroundColor: 'var(--amber-soft)', color: 'var(--amber)' }}
                >
                  High Utilizer (≥3)
                </span>
              )}
            </div>
          </div>

          <div className="mt-6 grid gap-5 sm:grid-cols-2">
            {/* Prior Utilization Sliders */}
            <SliderField
              id="feat-inpatient"
              label="Prior Inpatient Visits"
              hint="Strongest model driver"
              value={Number(features.number_inpatient ?? 0)}
              min={0}
              max={10}
              onChange={(v) => updateFeature('number_inpatient', v)}
            />
            <SliderField
              id="feat-emergency"
              label="Prior Emergency Visits"
              value={Number(features.number_emergency ?? 0)}
              min={0}
              max={10}
              onChange={(v) => updateFeature('number_emergency', v)}
            />
            <SliderField
              id="feat-outpatient"
              label="Prior Outpatient Visits"
              value={Number(features.number_outpatient ?? 0)}
              min={0}
              max={10}
              onChange={(v) => updateFeature('number_outpatient', v)}
            />
            <SliderField
              id="feat-los"
              label="Time in Hospital (days)"
              value={Number(features.time_in_hospital ?? 1)}
              min={1}
              max={14}
              onChange={(v) => updateFeature('time_in_hospital', v)}
            />
            <SliderField
              id="feat-meds"
              label="Medications Administered"
              value={Number(features.num_medications ?? 1)}
              min={1}
              max={50}
              onChange={(v) => updateFeature('num_medications', v)}
            />
            <SliderField
              id="feat-diagnoses"
              label="Number of Diagnoses"
              value={Number(features.number_diagnoses ?? 1)}
              min={1}
              max={16}
              onChange={(v) => updateFeature('number_diagnoses', v)}
            />
            <SliderField
              id="feat-labs"
              label="Lab Procedures"
              value={Number(features.num_lab_procedures ?? 1)}
              min={1}
              max={120}
              onChange={(v) => updateFeature('num_lab_procedures', v)}
            />

            {/* Age Bracket */}
            <div>
              <label htmlFor="feat-age" className="block text-xs font-semibold" style={{ color: 'var(--text-primary)' }}>
                Patient Age Bracket
              </label>
              <select
                id="feat-age"
                value={Number(features.age ?? 6)}
                onChange={(e) => updateFeature('age', Number(e.target.value))}
                className="mt-1.5 w-full rounded-lg border px-3 py-2 text-sm"
                style={{
                  borderColor: 'var(--border-strong)',
                  backgroundColor: 'var(--bg-surface-alt)',
                  color: 'var(--text-primary)',
                }}
              >
                {AGE_BRACKETS.map((b) => (
                  <option key={b.value} value={b.value}>
                    {b.label} years
                  </option>
                ))}
              </select>
            </div>

            {/* Discharge Disposition */}
            <div>
              <label htmlFor="feat-discharge" className="block text-xs font-semibold" style={{ color: 'var(--text-primary)' }}>
                Discharge Disposition
              </label>
              <select
                id="feat-discharge"
                value={String(features.discharge_disposition_id ?? '')}
                onChange={(e) => updateFeature('discharge_disposition_id', e.target.value)}
                className="mt-1.5 w-full rounded-lg border px-3 py-2 text-sm"
                style={{
                  borderColor: 'var(--border-strong)',
                  backgroundColor: 'var(--bg-surface-alt)',
                  color: 'var(--text-primary)',
                }}
              >
                {(categoryMap.get('discharge_disposition_id') ?? []).map((cat) => (
                  <option key={cat} value={cat}>
                    {cat.replaceAll('_', ' ')}
                  </option>
                ))}
              </select>
            </div>

            {/* Primary Diagnosis */}
            <div>
              <label htmlFor="feat-diag1" className="block text-xs font-semibold" style={{ color: 'var(--text-primary)' }}>
                Primary Diagnosis (ICD-9 Group)
              </label>
              <select
                id="feat-diag1"
                value={String(features.diag_1_group ?? '')}
                onChange={(e) => updateFeature('diag_1_group', e.target.value)}
                className="mt-1.5 w-full rounded-lg border px-3 py-2 text-sm"
                style={{
                  borderColor: 'var(--border-strong)',
                  backgroundColor: 'var(--bg-surface-alt)',
                  color: 'var(--text-primary)',
                }}
              >
                {(categoryMap.get('diag_1_group') ?? []).map((cat) => (
                  <option key={cat} value={cat}>
                    {cat.replaceAll('_', ' ')}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Collapsible All 37 Features */}
          <div className="mt-6 border-t pt-4" style={{ borderColor: 'var(--border-subtle)' }}>
            <button
              type="button"
              onClick={() => setShowAllFeatures((v) => !v)}
              aria-expanded={showAllFeatures}
              aria-controls="all-features-drawer"
              className="inline-flex items-center gap-2 text-xs font-semibold cursor-pointer"
              style={{ color: 'var(--accent-text)' }}
            >
              {showAllFeatures ? (
                <ChevronUp className="h-4 w-4" aria-hidden="true" />
              ) : (
                <ChevronDown className="h-4 w-4" aria-hidden="true" />
              )}
              <span>
                {showAllFeatures ? 'Hide' : 'Advanced: Show'} remaining {remainingCategoricalSpecs.length + 2} model features
              </span>
            </button>

            {showAllFeatures && (
              <div id="all-features-drawer" className="mt-4 grid gap-4 sm:grid-cols-3">
                <SliderField
                  id="feat-procs"
                  label="num_procedures"
                  value={Number(features.num_procedures ?? 0)}
                  min={0}
                  max={6}
                  onChange={(v) => updateFeature('num_procedures', v)}
                />
                <div>
                  <label htmlFor="feat-insulin" className="block text-xs font-semibold">
                    insulin (ordinal 0–3)
                  </label>
                  <select
                    id="feat-insulin"
                    value={Number(features.insulin ?? 0)}
                    onChange={(e) => updateFeature('insulin', Number(e.target.value))}
                    className="mt-1 w-full rounded-lg border px-2.5 py-1.5 text-xs"
                    style={{
                      borderColor: 'var(--border-strong)',
                      backgroundColor: 'var(--bg-surface-alt)',
                      color: 'var(--text-primary)',
                    }}
                  >
                    <option value={0}>0 — No</option>
                    <option value={1}>1 — Steady</option>
                    <option value={2}>2 — Down</option>
                    <option value={3}>3 — Up</option>
                  </select>
                </div>
                {remainingCategoricalSpecs.map((spec) => (
                  <div key={spec.column}>
                    <label htmlFor={`feat-${spec.column}`} className="block text-xs font-semibold truncate">
                      {spec.column}
                    </label>
                    <select
                      id={`feat-${spec.column}`}
                      value={String(features[spec.column] ?? spec.all_categories[0])}
                      onChange={(e) => updateFeature(spec.column, e.target.value)}
                      className="mt-1 w-full rounded-lg border px-2.5 py-1.5 text-xs"
                      style={{
                        borderColor: 'var(--border-strong)',
                        backgroundColor: 'var(--bg-surface-alt)',
                        color: 'var(--text-primary)',
                      }}
                    >
                      {spec.all_categories.map((cat) => (
                        <option key={cat} value={cat}>
                          {cat}
                        </option>
                      ))}
                    </select>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right: Risk Score + Threshold Confusion Matrix */}
        <div className="flex flex-col gap-6 lg:col-span-5">
          {/* Prediction Card */}
          <div
            className="rounded-2xl border p-6"
            style={{
              borderColor: isFlagged ? 'var(--rose)' : 'var(--accent)',
              backgroundColor: 'var(--bg-surface)',
            }}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
                30-Day Readmission Risk Score
              </span>
              <span
                className="rounded-full px-3 py-0.5 text-xs font-semibold"
                style={{
                  backgroundColor: isFlagged ? 'var(--rose-soft)' : 'var(--accent-soft)',
                  color: isFlagged ? 'var(--rose)' : 'var(--accent-text)',
                }}
              >
                {isFlagged ? 'Flagged for Follow-Up' : 'Standard Discharge'}
              </span>
            </div>

            <div className="mt-4 flex items-baseline gap-3">
              <span className="font-mono text-5xl font-bold tracking-tight">
                {(probability * 100).toFixed(1)}%
              </span>
              <span className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                vs. {(evaluation.test_base_rate * 100).toFixed(1)}% cohort base rate
              </span>
            </div>

            {/* Progress Bar */}
            <div className="mt-4">
              <div
                className="relative h-3 w-full overflow-hidden rounded-full"
                style={{ backgroundColor: 'var(--bg-surface-alt)' }}
              >
                <div
                  className="h-full rounded-full transition-all duration-200"
                  style={{
                    width: `${Math.min(100, Math.max(2, probability * 100))}%`,
                    backgroundColor: isFlagged ? 'var(--rose)' : 'var(--accent)',
                  }}
                />
                <div
                  aria-hidden="true"
                  className="absolute top-0 bottom-0 w-0.5"
                  style={{
                    left: `${threshold * 100}%`,
                    backgroundColor: 'var(--text-primary)',
                  }}
                />
              </div>
            </div>

            {/* Decision Threshold Slider */}
            <div className="mt-6 border-t pt-4" style={{ borderColor: 'var(--border-subtle)' }}>
              <div className="flex items-center justify-between text-xs font-semibold">
                <label htmlFor="threshold-slider">Decision Threshold</label>
                <span className="font-mono">{threshold.toFixed(2)}</span>
              </div>
              <input
                id="threshold-slider"
                type="range"
                min={0.2}
                max={0.8}
                step={0.01}
                value={threshold}
                onChange={(e) => setThreshold(Number(e.target.value))}
                className="mt-2 w-full cursor-pointer"
              />
              <p className="mt-1.5 text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                Screening signal only — not a clinical diagnosis. Lowering the threshold catches
                more true readmissions at the cost of more follow-up calls.
              </p>
            </div>
          </div>

          {/* Live Test-Set Confusion Matrix */}
          <div
            className="rounded-2xl border p-6"
            style={{
              borderColor: 'var(--border-subtle)',
              backgroundColor: 'var(--bg-surface)',
            }}
          >
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-bold">
                Test-Set Impact @ {threshold.toFixed(2)}
              </h3>
              <span className="font-mono text-xs" style={{ color: 'var(--text-muted)' }}>
                n = {evaluation.test_encounters.toLocaleString()}
              </span>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-2.5 text-center">
              <div className="rounded-xl p-3" style={{ backgroundColor: 'var(--accent-soft)' }}>
                <div className="font-mono text-lg font-bold" style={{ color: 'var(--accent-text)' }}>
                  {confusion.tp.toLocaleString()}
                </div>
                <div className="text-[11px]" style={{ color: 'var(--text-secondary)' }}>
                  True Positives (Caught)
                </div>
              </div>
              <div className="rounded-xl p-3" style={{ backgroundColor: 'var(--amber-soft)' }}>
                <div className="font-mono text-lg font-bold" style={{ color: 'var(--amber)' }}>
                  {confusion.fp.toLocaleString()}
                </div>
                <div className="text-[11px]" style={{ color: 'var(--text-secondary)' }}>
                  False Positives (Extra Calls)
                </div>
              </div>
              <div className="rounded-xl p-3" style={{ backgroundColor: 'var(--rose-soft)' }}>
                <div className="font-mono text-lg font-bold" style={{ color: 'var(--rose)' }}>
                  {confusion.fn.toLocaleString()}
                </div>
                <div className="text-[11px]" style={{ color: 'var(--text-secondary)' }}>
                  False Negatives (Missed)
                </div>
              </div>
              <div className="rounded-xl p-3" style={{ backgroundColor: 'var(--bg-surface-alt)' }}>
                <div className="font-mono text-lg font-bold" style={{ color: 'var(--text-primary)' }}>
                  {confusion.tn.toLocaleString()}
                </div>
                <div className="text-[11px]" style={{ color: 'var(--text-secondary)' }}>
                  True Negatives
                </div>
              </div>
            </div>

            <div className="mt-4 grid grid-cols-3 gap-2 border-t pt-3 text-center" style={{ borderColor: 'var(--border-subtle)' }}>
              <div>
                <div className="font-mono text-sm font-bold">{(confusion.recall * 100).toFixed(1)}%</div>
                <div className="text-[11px]" style={{ color: 'var(--text-muted)' }}>Recall</div>
              </div>
              <div>
                <div className="font-mono text-sm font-bold">{(confusion.precision * 100).toFixed(1)}%</div>
                <div className="text-[11px]" style={{ color: 'var(--text-muted)' }}>Precision</div>
              </div>
              <div>
                <div className="font-mono text-sm font-bold">{confusion.f1.toFixed(4)}</div>
                <div className="text-[11px]" style={{ color: 'var(--text-muted)' }}>F1 (Class 1)</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

interface SliderFieldProps {
  id: string;
  label: string;
  hint?: string;
  value: number;
  min: number;
  max: number;
  onChange: (val: number) => void;
}

function SliderField({ id, label, hint, value, min, max, onChange }: SliderFieldProps) {
  return (
    <div>
      <div className="flex items-center justify-between gap-2">
        <label htmlFor={id} className="text-xs font-semibold" style={{ color: 'var(--text-primary)' }}>
          {label}
        </label>
        <span className="font-mono text-xs font-semibold" style={{ color: 'var(--accent-text)' }}>
          {value}
        </span>
      </div>
      {hint && (
        <div className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
          {hint}
        </div>
      )}
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="mt-1.5 w-full cursor-pointer"
      />
    </div>
  );
}
