import { Component, useEffect, useMemo } from "react";
import { useParams } from "react-router";
import { ClientOnly } from "@/components/ClientOnly";
import { useAppContext } from "@/context/useAppContext";
import { FilterBar } from "@/components/FilterBar";
import { MatrixView } from "@/components/MatrixView";
import { DetailPanel } from "@/components/DetailPanel";
import { Seo, MAX_TOP_TECHNIQUES, type SeoTopTechnique } from "@/components/Seo";
import type { DataStore } from "@triathic/mke-core";

// DetailPanel is imported statically on purpose. It is the main content of the
// pre-rendered /technique/:id pages. Behind lazy() and <Suspense> React could
// only hydrate it once its chunk had arrived; any update before that (it
// happens on every load slower than the local network) made React throw the
// pre-rendered panel away and render it again from the "Loading…" fallback
// (React error 421). The chunk was 11 kB.

interface ErrorBoundaryState {
  hasError: boolean;
  error?: Error;
}

class ErrorBoundary extends Component<
  { children: React.ReactNode; fallback?: React.ReactNode },
  ErrorBoundaryState
> {
  state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, error };
  }

  render(): React.ReactNode {
    if (this.state.hasError) {
      return (
        this.props.fallback ?? (
          <div className="rounded border border-red-500/50 bg-red-500/10 p-4 text-red-400 text-sm">
            Something went wrong.
          </div>
        )
      );
    }
    return this.props.children;
  }
}

function pickTopTechniques(dataStore: DataStore): SeoTopTechnique[] {
  const entries: Array<{ id: string; name: string; count: number }> = [];
  for (const [id, mappings] of dataStore.mappingsByTechnique) {
    if (mappings.length === 0) continue;
    const technique = dataStore.techniques.get(id);
    if (technique === undefined) continue;
    entries.push({ id, name: technique.name, count: mappings.length });
  }
  entries.sort((a, b) => (b.count - a.count) || a.id.localeCompare(b.id));
  return entries.slice(0, MAX_TOP_TECHNIQUES).map(({ id, name }) => ({ id, name }));
}

export default function MatrixPage() {
  const { state, selectTechnique, setFilter } = useAppContext();
  const params = useParams<{ id: string }>();
  const idFromUrl = params.id ?? null;

  useEffect(() => {
    if (idFromUrl !== state.selectedTechniqueId) {
      selectTechnique(idFromUrl);
    }
  }, [idFromUrl, selectTechnique, state.selectedTechniqueId]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const sp = new URLSearchParams(window.location.search);
    const q = sp.get("q");
    const hasKql = sp.get("hasKql");
    const patch: Parameters<typeof setFilter>[0] = {};
    if (q !== null && q.length > 0) patch.searchQuery = q;
    if (hasKql === "true") patch.showOnlyWithKql = true;
    if (Object.keys(patch).length > 0) setFilter(patch);
  }, [setFilter]);

  const seoTopTechniques = useMemo<SeoTopTechnique[]>(
    () => (idFromUrl || state.dataStore === null ? [] : pickTopTechniques(state.dataStore)),
    [idFromUrl, state.dataStore]
  );

  if (state.error) {
    return (
      <div className="flex flex-1 items-center justify-center bg-surface p-4">
        <div className="max-w-md text-center text-red-400">
          <p className="font-medium">Failed to load data</p>
          <p className="mt-2 text-sm">{state.error}</p>
        </div>
      </div>
    );
  }

  if (!state.dataStore) {
    return (
      <div className="flex flex-1 items-center justify-center bg-surface p-4">
        <div className="max-w-md text-center text-red-400">
          <p className="font-medium">App state is invalid</p>
          <p className="mt-2 text-sm">Data store is missing.</p>
        </div>
      </div>
    );
  }

  const dataStore = state.dataStore;
  const seoTechnique = idFromUrl ? dataStore.techniques.get(idFromUrl) : undefined;
  const seoMappings = idFromUrl
    ? dataStore.mappingsByTechnique.get(idFromUrl) ?? []
    : [];

  return (
    <>
      <Seo
        technique={seoTechnique}
        mappings={seoMappings}
        topTechniques={seoTopTechniques}
      />
      <FilterBar />
      <div className="flex flex-1 overflow-hidden">
        <main className="flex-1 overflow-auto md:overflow-hidden">
          <ErrorBoundary>
            <ClientOnly>
              {() => <MatrixView dataStore={dataStore} />}
            </ClientOnly>
          </ErrorBoundary>
        </main>
        {state.selectedTechniqueId && (
          <ErrorBoundary fallback={<div className="p-4 text-red-400">Detail panel error.</div>}>
            <DetailPanel dataStore={dataStore} />
          </ErrorBoundary>
        )}
      </div>
    </>
  );
}
