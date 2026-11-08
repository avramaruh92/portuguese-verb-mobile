import { composeSentence } from "../sentences/lookup";
import type { SentenceSlot } from "../sentences/types";

// D-18 / A11Y-03: the VoiceOver string. The form is always spoken, even when
// correct (unlike the visual verdict, D-07). Sentence and translation are
// joined by one space; fixture `after` strings already end with punctuation.
export function buildAnnouncement(args: {
  correct: boolean;
  correctAnswer: string;
  sentence: SentenceSlot | undefined;
}): string {
  const { correct, correctAnswer, sentence } = args;
  const head = correct
    ? `Correct! ${correctAnswer}.`
    : `Incorrect. The answer is ${correctAnswer}.`;
  if (!sentence) return head;
  return `${head} Example: ${composeSentence(sentence, correctAnswer)} ${sentence.translation}`;
}
