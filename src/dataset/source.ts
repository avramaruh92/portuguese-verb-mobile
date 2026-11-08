import { verbs as localVerbs } from "./verbs";
import { fetchRemoteVerbs } from "./remote";
import type { Verb } from "./types";
import type { LearningContent } from "../learning/types";
import type { Sentences } from "../sentences/types";

export type VerbSource = "remote" | "local";

export interface ResolvedVerbs {
  verbs: Verb[];
  source: VerbSource;
  learning: LearningContent | undefined;
  sentences: Sentences | undefined;
}

let cachedResult: Promise<ResolvedVerbs> | null = null;
// Source of the settled cachedResult (null while the first resolution is
// still pending). Lets resolveVerbs() decide synchronously whether a
// background remote retry is warranted.
let settledSource: VerbSource | null = null;
let refreshInFlight: Promise<void> | null = null;

async function resolve(): Promise<ResolvedVerbs> {
  try {
    const { verbs, learning, sentences } = await fetchRemoteVerbs();
    return { verbs, source: "remote" as const, learning, sentences };
  } catch {
    // No bundled sentences exist, so offline quizzes are standard-only (D-11).
    return {
      verbs: localVerbs,
      source: "local" as const,
      learning: undefined,
      sentences: undefined,
    };
  }
}

function startInitialResolve(): Promise<ResolvedVerbs> {
  const pending = resolve().then((result) => {
    settledSource = result.source;
    return result;
  });
  cachedResult = pending;
  return pending;
}

// Stale-while-revalidate for the local fallback (Phase 36 WR-01): with a 15s
// content timeout, a cold-booting backend at launch would otherwise pin the
// bundled dataset for the whole process lifetime. When the cached result is
// "local", callers still get it immediately (no added blocking), but a single
// background retry is started; if it succeeds, the NEXT resolveVerbs() call
// gets remote content. A remote result is never re-fetched. In-progress
// sessions are unaffected because useQuizStore snapshots verbs/learning/sentences/source at
// startQuiz (FETCH-04).
function refreshInBackground(): void {
  if (refreshInFlight) return;
  refreshInFlight = (async () => {
    try {
      const { verbs, learning, sentences } = await fetchRemoteVerbs();
      // sentences must be carried here too, or a cold-start retry would drop
      // them from the cache (SENT-02).
      cachedResult = Promise.resolve({
        verbs,
        source: "remote" as const,
        learning,
        sentences,
      });
      settledSource = "remote";
    } catch {
      // Stay on the local fallback; a later resolveVerbs() call retries.
    } finally {
      refreshInFlight = null;
    }
  })();
}

export function prefetch(): void {
  if (!cachedResult) {
    startInitialResolve();
  }
}

export function resolveVerbs(): Promise<ResolvedVerbs> {
  if (!cachedResult) {
    return startInitialResolve();
  }
  if (settledSource === "local") {
    refreshInBackground();
  }
  return cachedResult;
}
