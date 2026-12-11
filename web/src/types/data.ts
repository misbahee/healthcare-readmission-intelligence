export type FeatureValue = string | number;
export type EncounterFeatures = Record<string, FeatureValue>;

export interface OneHotSpec {
  column: string;
  all_categories: string[];
  kept_categories: string[];
}

export interface ScalerSpec {
  columns: string[];
  mean: number[];
  scale: number[];
}

export interface DecisionTreeSpec {
  left: number[];
  right: number[];
  feature: number[];
  threshold: number[];
  value: number[];
}

export interface EncounterPreset {
  id: string;
  label: string;
  description: string;
  expected_gb_prob: number;
  features: EncounterFeatures;
}

export interface GbModelArtifact {
  model_name: string;
  init_score: number;
  learning_rate: number;
  high_utilizer_threshold: number;
  one_hot: OneHotSpec[];
  scaler: ScalerSpec;
  remainder: string[];
  n_features: number;
  trees: DecisionTreeSpec[];
  presets: EncounterPreset[];
}

export interface LeaderboardRow {
  model: string;
  roc_auc: number;
  f1: number;
  recall: number;
  precision: number;
  badge: string | null;
}

export interface RocPoint {
  fpr: number;
  tpr: number;
}

export interface FeatureImportanceItem {
  feature: string;
  importance: number;
}

export interface ThresholdBin {
  min: number;
  pos: number;
  neg: number;
}

export interface EvaluationArtifact {
  test_encounters: number;
  test_positives: number;
  test_base_rate: number;
  leaderboard: LeaderboardRow[];
  roc_curves: Record<string, RocPoint[]>;
  top_features: FeatureImportanceItem[];
  a1c_combined_importance: number;
  threshold_bins: ThresholdBin[];
}

export interface NotebookCell {
  type: 'markdown' | 'code';
  content: string;
  text_output?: string | null;
  images?: string[];
}

export interface NotebookDoc {
  id: string;
  number: string;
  title: string;
  filename: string;
  cell_count: number;
  chart_count: number;
  cells: NotebookCell[];
}

export interface NotebooksArtifact {
  notebooks: NotebookDoc[];
}
