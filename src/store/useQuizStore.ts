import { create } from "zustand";
import { generate } from "../quiz/engine";
import type { GenerateOptions, QuizSession } from "../quiz/types";
import { InsufficientVerbsError } from "../quiz/types";
import { resolveVerbs } from "../dataset/source";
import type { VerbSource } from "../dataset/source";
import type { Verb } from "../dataset/types";
import type { LearningContent } from "../learning/types";
import type { Sentences } from "../sentences/types";

type QuizStatus = "idle" | "error" | "in-progress" | "completed";

const INSUFFICIENT_VERBS_MESSAGE =
  "Not enough verbs for that combination — try selecting more tenses or a different verb mode.";

interface QuizStoreState {
  status: QuizStatus;
  filters: GenerateOptions | null;
  session: QuizSession | null;
  currentIndex: number;
  answers: (string | null)[];
  lockedChoice: string | null;
  errorMessage: string | null;
  verbs: Verb[];
  learning: LearningContent | undefined;
  // Snapshotted at startQuiz like verbs/learning/source (FETCH-04) so a
  // background refresh cannot change it mid-quiz. Each question embeds its own
  // sentence at generation time (Phase 41, SENT-03); this field is kept for
  // the Phase 40 snapshot tests, screens read only `question.sentence`.
  sentences: Sentences | undefined;
  // Dataset source snapshotted at startQuiz, so the OfflinePill on the
  // quiz/results screens describes the content this session actually uses
  // even if a background retry later switches resolveVerbs() to remote.
  source: VerbSource | null;
  startQuiz: (options: GenerateOptions) => Promise<void>;
  selectAnswer: (choice: string) => void;
  advance: () => void;
  reset: () => void;
}

const initialState = {
  status: "idle" as QuizStatus,
  filters: null,
  session: null,
  currentIndex: 0,
  answers: [] as (string | null)[],
  lockedChoice: null,
  errorMessage: null,
  verbs: [] as Verb[],
  learning: undefined as LearningContent | undefined,
  sentences: undefined as Sentences | undefined,
  source: null as VerbSource | null,
};

// Incrementing call token so that a stale (superseded) startQuiz call
// cannot overwrite state after a newer call has already started/finished —
// e.g. a double-tap where the first call's resolveVerbs() resolves last.
let startToken = 0;

export const useQuizStore = create<QuizStoreState>((set, get) => ({
  ...initialState,

  startQuiz: async (options: GenerateOptions) => {
    const token = ++startToken;
    try {
      const { verbs, learning, sentences, source } = await resolveVerbs();
      if (token !== startToken) return; // superseded by a newer call
      const session = generate(options, undefined, verbs, sentences);
      set({
        status: "in-progress",
        filters: options,
        session,
        currentIndex: 0,
        answers: [],
        lockedChoice: null,
        errorMessage: null,
        verbs,
        learning,
        sentences,
        source,
      });
    } catch (error) {
      if (token !== startToken) return; // superseded by a newer call
      if (error instanceof InsufficientVerbsError) {
        set({
          status: "error",
          errorMessage: INSUFFICIENT_VERBS_MESSAGE,
          session: null,
          filters: options,
          currentIndex: 0,
          answers: [],
          lockedChoice: null,
          // No session exists, so no snapshot may survive from a previous
          // one (WR-02, SENT-03). Screens read question.sentence, not this field.
          verbs: [],
          learning: undefined,
          sentences: undefined,
          source: null,
        });
        return;
      }
      throw error;
    }
  },

  selectAnswer: (choice: string) => {
    if (get().lockedChoice !== null) return;
    set({ lockedChoice: choice });
  },

  advance: () => {
    const { session, currentIndex, answers, lockedChoice } = get();
    if (!session) return;
    const nextAnswers = [...answers, lockedChoice];
    if (currentIndex + 1 >= session.questions.length) {
      set({ answers: nextAnswers, status: "completed" });
      return;
    }
    set({
      answers: nextAnswers,
      currentIndex: currentIndex + 1,
      lockedChoice: null,
    });
  },

  reset: () => {
    set({ ...initialState });
  },
}));
