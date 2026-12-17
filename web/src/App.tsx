import { useEffect, useState } from 'react';
import { HeroOverview } from './components/HeroOverview';
import { MethodologySection } from './components/MethodologySection';
import { Navbar } from './components/Navbar';
import { NotebookExplorer } from './components/NotebookExplorer';
import { ResultsSection } from './components/ResultsSection';
import { ScreeningDemo } from './components/ScreeningDemo';
import type {
  EvaluationArtifact,
  GbModelArtifact,
  NotebooksArtifact,
} from './types/data';

interface AppData {
  model: GbModelArtifact;
  evaluation: EvaluationArtifact;
  notebooks: NotebooksArtifact;
}

export function App() {
  const [data, setData] = useState<AppData | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        const [modelRes, evalRes, nbRes] = await Promise.all([
          fetch('/data/gb_model.json'),
          fetch('/data/evaluation.json'),
          fetch('/data/notebooks.json'),
        ]);
        if (!modelRes.ok || !evalRes.ok || !nbRes.ok) {
          throw new Error('Failed to load static model or research artifacts.');
        }
        const [model, evaluation, notebooks] = await Promise.all([
          modelRes.json() as Promise<GbModelArtifact>,
          evalRes.json() as Promise<EvaluationArtifact>,
          nbRes.json() as Promise<NotebooksArtifact>,
        ]);
        if (!cancelled) {
          setData({ model, evaluation, notebooks });
        }
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Unknown loading error');
        }
      }
    }
    load();
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />

      <main className="flex-1">
        <HeroOverview />

        {error && (
          <div className="mx-auto max-w-6xl px-5 py-8 sm:px-8">
            <div
              className="rounded-xl border p-4 text-sm"
              style={{
                borderColor: 'var(--rose)',
                backgroundColor: 'var(--rose-soft)',
                color: 'var(--rose)',
              }}
            >
              {error}
            </div>
          </div>
        )}

        {!data && !error && (
          <div className="mx-auto max-w-6xl px-5 py-12 sm:px-8">
            <div
              className="rounded-2xl border p-8 text-center text-sm"
              style={{
                borderColor: 'var(--border-subtle)',
                backgroundColor: 'var(--bg-surface)',
                color: 'var(--text-secondary)',
              }}
            >
              Loading trained Gradient Boosting model and evaluation artifacts...
            </div>
          </div>
        )}

        {data && (
          <>
            <ScreeningDemo model={data.model} evaluation={data.evaluation} />
            <ResultsSection evaluation={data.evaluation} />
            <MethodologySection />
            <NotebookExplorer notebooks={data.notebooks.notebooks} />
          </>
        )}
      </main>

      <footer
        className="border-t py-8 text-center text-xs"
        style={{
          borderColor: 'var(--border-subtle)',
          color: 'var(--text-muted)',
        }}
      >
        <div className="mx-auto max-w-6xl px-5 sm:px-8 flex flex-wrap items-center justify-between gap-2">
          <span>Healthcare Readmission Intelligence · Diabetes 130-US Hospitals (1999–2008)</span>
          <span className="font-mono">readmission.themisbah.xyz · Zero-Backend Static Build</span>
        </div>
      </footer>
    </div>
  );
}

export default App;
