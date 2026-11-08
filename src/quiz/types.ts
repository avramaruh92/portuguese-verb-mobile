import type { Tense, Subject } from "../dataset/types";
import type { SentenceSlot } from "../sentences/types";

export interface Triple {
  verb: string;
  tense: Tense;
  subject: Subject;
}

export interface QuestionCore extends Triple {
  choices: string[];
  correctAnswer: string;
}

// D-12/D-13: discriminated union on a required questionType. `sentence` is a
// required key (value may be undefined on standard questions), following the
// `learning: LearningContent | undefined` precedent.
export interface StandardQuestion extends QuestionCore {
  questionType: "standard";
  sentence: SentenceSlot | undefined;
}

export interface BlankQuestion extends QuestionCore {
  questionType: "fill_in_the_blank";
  sentence: SentenceSlot;
}

export type Question = StandardQuestion | BlankQuestion;

export interface QuizSession {
  questions: Question[];
}

export type VerbMode = "regular_only" | "mixed" | "irregular_only";

export interface GenerateOptions {
  tenses: Tense[];
  verbMode: VerbMode;
}

export class InsufficientVerbsError extends Error {
  constructor(
    public readonly eligibleCount: number,
    public readonly required: number,
  ) {
    super(
      `Insufficient eligible questions: ${eligibleCount} available, ${required} required`,
    );
    this.name = "InsufficientVerbsError";
  }
}
