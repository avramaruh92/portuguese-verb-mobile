import type { SentenceSlot } from "../sentences/types";

export interface SentenceParts {
  before: string;
  form: string;
  after: string;
}

// EXMP-02 / D-12: the highlighted form is the caller's conjugations[tense][subject]
// (question.correctAnswer), never derived from sentence text. before/after are
// passed through raw: no trimming, no Unicode normalisation.
export function sentenceParts(slot: SentenceSlot, form: string): SentenceParts {
  return { before: slot.before, form, after: slot.after };
}
