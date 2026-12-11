import type {
  DecisionTreeSpec,
  EncounterFeatures,
  GbModelArtifact,
  ThresholdBin,
} from '../types/data';

/**
 * Replicates scikit-learn ColumnTransformer + GradientBoostingClassifier.predict_proba
 * in pure TypeScript with zero backend dependencies.
 */
export function encodeAndScale(
  rawFeatures: EncounterFeatures,
  model: GbModelArtifact
): Float64Array {
  const out = new Float64Array(model.n_features);
  let idx = 0;

  // 1. OneHotEncoder (drop='first', handle_unknown='ignore')
  for (const spec of model.one_hot) {
    const val = String(rawFeatures[spec.column] ?? '');
    for (const cat of spec.kept_categories) {
      out[idx++] = val === cat ? 1 : 0;
    }
  }

  // 2. StandardScaler
  const { columns, mean, scale } = model.scaler;
  for (let i = 0; i < columns.length; i++) {
    const rawVal = Number(rawFeatures[columns[i]] ?? 0);
    const s = scale[i] === 0 ? 1 : scale[i];
    out[idx++] = (rawVal - mean[i]) / s;
  }

  // 3. Remainder passthrough
  for (const col of model.remainder) {
    out[idx++] = Number(rawFeatures[col] ?? 0);
  }

  return out;
}

function evalTree(tree: DecisionTreeSpec, vec: Float64Array): number {
  let node = 0;
  while (tree.left[node] !== -1) {
    const featIdx = tree.feature[node];
    if (vec[featIdx] <= tree.threshold[node]) {
      node = tree.left[node];
    } else {
      node = tree.right[node];
    }
  }
  return tree.value[node];
}

export function predictReadmissionProbability(
  rawFeatures: EncounterFeatures,
  model: GbModelArtifact
): number {
  // Derive engineered prior-utilization fields consistently
  const inpatient = Number(rawFeatures.number_inpatient ?? 0);
  const emergency = Number(rawFeatures.number_emergency ?? 0);
  const outpatient = Number(rawFeatures.number_outpatient ?? 0);
  const totalPrior = inpatient + emergency + outpatient;
  const enriched: EncounterFeatures = {
    ...rawFeatures,
    total_prior_visits: totalPrior,
    high_utilizer: totalPrior >= model.high_utilizer_threshold ? 1 : 0,
  };

  const vec = encodeAndScale(enriched, model);
  let rawScore = model.init_score;
  for (const tree of model.trees) {
    rawScore += model.learning_rate * evalTree(tree, vec);
  }
  return 1 / (1 + Math.exp(-rawScore));
}

export interface ThresholdConfusion {
  tp: number;
  fp: number;
  tn: number;
  fn: number;
  precision: number;
  recall: number;
  f1: number;
  flaggedRate: number;
}

export function computeThresholdMetrics(
  bins: ThresholdBin[],
  threshold: number
): ThresholdConfusion {
  let tp = 0;
  let fp = 0;
  let tn = 0;
  let fn = 0;

  for (const bin of bins) {
    if (bin.min >= threshold) {
      tp += bin.pos;
      fp += bin.neg;
    } else {
      fn += bin.pos;
      tn += bin.neg;
    }
  }

  const precision = tp + fp > 0 ? tp / (tp + fp) : 0;
  const recall = tp + fn > 0 ? tp / (tp + fn) : 0;
  const f1 = precision + recall > 0 ? (2 * precision * recall) / (precision + recall) : 0;
  const total = tp + fp + tn + fn;
  const flaggedRate = total > 0 ? (tp + fp) / total : 0;

  return { tp, fp, tn, fn, precision, recall, f1, flaggedRate };
}
