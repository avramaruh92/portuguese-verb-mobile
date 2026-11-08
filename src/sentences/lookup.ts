import type { Subject, Tense } from "../dataset/types";
import { sentenceParts } from "../quiz/sentenceParts";
import type { SentenceSlot, Sentences } from "./types";

// Keyed by verb name, never array position (D-04). Own-property checks at the
// verb, tense and subject levels so inherited keys like "constructor" never
// resolve (T-40-01).
export function getSentence(
  sentences: Sentences | undefined,
  verb: string,
  tense: Tense,
  subject: Subject,
): SentenceSlot | undefined {
  if (!sentences) return undefined;
  if (!Object.prototype.hasOwnProperty.call(sentences.verbs, verb)) return undefined;
  const byTense = sentences.verbs[verb];
  if (!byTense || !Object.prototype.hasOwnProperty.call(byTense, tense)) return undefined;
  const bySubject = byTense[tense];
  if (!bySubject || !Object.prototype.hasOwnProperty.call(bySubject, subject)) return undefined;
  return bySubject[subject];
}

// Backend join rule: before + conjugations[tense][subject] + after; the
// conjugated word is never inside the slot. IN-03: built from sentenceParts so
// the spoken string (announce.ts) and the visual ExamplePanel share one split.
export function composeSentence(slot: SentenceSlot, conjugated: string): string {
  const { before, form, after } = sentenceParts(slot, conjugated);
  return before + form + after;
}
