import type { Tense, Subject } from "../dataset/types";
import type { SentenceSlot } from "../sentences/types";
import { subjectLabels, tenseGrammarNames, tenseLabels } from "./labels";

// D-06 / D-07: the blank is a constant run of exactly 6 underscores, the same
// for every question and independent of the answer's length, so a same-verb
// question never leaks a length hint.
export const BLANK_RUN = "______";

// D-10 / A11Y-01: the unanswered VoiceOver label. It takes only the slot (never
// the form), so the correct answer cannot leak into the label by construction.
// The raw before/after used for rendering are untouched (EXMP-02); these trims
// apply to the label only.
export function buildBlankLabel(sentence: SentenceSlot): string {
  const left = sentence.before.trim().replace(/[,;:]+$/, "").trim();
  const right = sentence.after.trim().replace(/^,+/, "").trim();

  let label = left ? `${left}, blank` : "blank";
  if (right) {
    // Append directly when the right side already starts with sentence-ending
    // or closing punctuation, so "Ontem eu " + "." reads "Ontem eu, blank."
    // rather than "Ontem eu, blank, .". (IN-02)
    label += ".!?;:…)\"”»".includes(right.charAt(0)) ? right : `, ${right}`;
  }
  return label;
}

// D-08 / BLANK-01: the hint line mirrors the standard meta row format, including
// the grammar name for the past tenses, but leads with the infinitive instead of
// the translation. The separator is the middle dot U+00B7 with one space on each
// side, identical to the meta row.
export function buildHintLine(args: {
  infinitive: string;
  translation: string;
  tense: Tense;
  subject: Subject;
}): string {
  const { infinitive, translation, tense, subject } = args;
  const grammar = tenseGrammarNames[tense];
  const withTranslation = translation ? ` (${translation})` : "";
  const withGrammar = grammar ? ` (${grammar})` : "";
  return `${infinitive}${withTranslation} · ${tenseLabels[tense]}${withGrammar} · ${subjectLabels[subject]}`;
}
