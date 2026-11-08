import type { Verb, Tense, Subject } from "../dataset/types";
import { SUBJECTS, TENSES } from "../dataset/types";
import { verbs as localVerbs } from "../dataset/verbs";
import { getSentence } from "../sentences/lookup";
import type { SentenceSlot, Sentences } from "../sentences/types";
import { shuffle } from "./random";
import type {
  BlankQuestion,
  GenerateOptions,
  QuestionCore,
  QuizSession,
  StandardQuestion,
  Triple,
} from "./types";
import { InsufficientVerbsError } from "./types";

const QUESTIONS_PER_SESSION = 10;
const DISTRACTOR_COUNT = 3;
// Always 5 blanks when >= 5 eligible slots; no randomised count (D-03).
const MAX_BLANKS = 5;

// Preterite/imperfect are the classic beginner confusion pair (D-01) — when the
// question tense is one of these, its pair is the top-priority tier-2 candidate.
// present_indicative/future intentionally have no entry (no special ordering, D-02).
const TENSE_PAIRS: Partial<Record<Tense, Tense>> = {
  preterite: "imperfect",
  imperfect: "preterite",
};

export function generate(
  options: GenerateOptions,
  random: () => number = Math.random,
  verbs: Verb[] = localVerbs,
  sentences?: Sentences,
): QuizSession {
  const eligibleVerbs = verbs.filter((v) => {
    if (options.verbMode === "regular_only") return !v.isIrregular;
    if (options.verbMode === "irregular_only") return v.isIrregular;
    return true;
  });
  const pool: Triple[] = eligibleVerbs.flatMap((v) =>
    options.tenses.flatMap((tense) =>
      SUBJECTS.map((subject) => ({ verb: v.verb, tense, subject })),
    ),
  );
  // D-01: same error values sampleTriples would throw, raised up front.
  if (pool.length < QUESTIONS_PER_SESSION) {
    throw new InsufficientVerbsError(pool.length, QUESTIONS_PER_SESSION);
  }
  // QMIX-01..05, D-02: eligibility is RNG-free; zero eligible (or no sentences)
  // falls through to the untouched legacy path so output and RNG count match the golden.
  const eligibleTriples: Triple[] = [];
  const slotByKey = new Map<string, SentenceSlot>();
  // Built once, shared by eligibility and blank construction (IN-01). RNG-free.
  const verbByName = new Map(eligibleVerbs.map((v) => [v.verb, v]));
  if (sentences) {
    for (const triple of pool) {
      // noUncheckedIndexedAccess-safe: pool is built from eligibleVerbs
      const slot = isBlankEligible(triple, verbByName.get(triple.verb)!, sentences);
      if (slot) {
        eligibleTriples.push(triple);
        slotByKey.set(tripleKey(triple), slot);
      }
    }
  }
  if (sentences && eligibleTriples.length > 0) {
    // RNG order: selectQuizTriples -> blank choices -> standard choices -> final shuffle.
    const { blanks, standards } = selectQuizTriples(pool, eligibleTriples, random);
    const blankQs = blanks.map((t) =>
      // noUncheckedIndexedAccess-safe: blanks come from eligibleTriples (map + slot set together)
      toBlankQuestion(t, verbByName.get(t.verb)!, slotByKey.get(tripleKey(t))!, random),
    );
    const standardQs = standards.map((t) =>
      toStandardQuestion(buildQuestion(t, eligibleVerbs, random), sentences),
    );
    return { questions: shuffle([...blankQs, ...standardQs], random) };
  }
  const sampled = sampleTriples(pool, QUESTIONS_PER_SESSION, random);
  const questions = sampled.map((triple) =>
    toStandardQuestion(buildQuestion(triple, eligibleVerbs, random), sentences),
  );
  return { questions };
}

function tripleKey(t: Triple): string {
  return `${t.verb}|${t.tense}|${t.subject}`;
}

// D-03, D-05, D-06: blanks prefer distinct verbs, relaxed fill if too few verbs;
// standards come from the remainder with no verb constraint.
// Precondition (IN-03): every triple in `eligible` is also in `pool`. It is not
// checked here; generate() upholds it by deriving eligible from pool. An
// out-of-pool eligible triple would surface as a blank outside the filters.
export function selectQuizTriples(
  pool: readonly Triple[],
  eligible: readonly Triple[],
  random: () => number,
): { blanks: Triple[]; standards: Triple[] } {
  const blankCount = Math.min(MAX_BLANKS, eligible.length);
  const shuffled = shuffle(eligible, random);
  const blanks: Triple[] = [];
  const usedVerbs = new Set<string>();
  for (const t of shuffled) {
    if (blanks.length >= blankCount) break;
    if (usedVerbs.has(t.verb)) continue;
    usedVerbs.add(t.verb);
    blanks.push(t);
  }
  if (blanks.length < blankCount) {
    const picked = new Set(blanks.map(tripleKey));
    for (const t of shuffled) {
      if (blanks.length >= blankCount) break;
      if (picked.has(tripleKey(t))) continue;
      picked.add(tripleKey(t));
      blanks.push(t);
    }
  }
  const taken = new Set(blanks.map(tripleKey));
  const rest = pool.filter((t) => !taken.has(tripleKey(t)));
  // Precondition: pool has unique triples (validateDataset rejects duplicate verb
  // names, WR-01). With pool.length >= 10 and blanks <= 5, rest then holds at least
  // 10 - blanks.length triples. Duplicate triples would let this slice return short.
  const standards = shuffle(rest, random).slice(0, QUESTIONS_PER_SESSION - blanks.length);
  return { blanks, standards };
}

// D-10, D-13: correctAnswer is the bare conjugated form; choices are same-verb only.
export function toBlankQuestion(
  triple: Triple,
  verb: Verb,
  slot: SentenceSlot,
  random: () => number,
): BlankQuestion {
  const correctAnswer = verb.conjugations[triple.tense][triple.subject];
  const choices = shuffle(
    [correctAnswer, ...pickBlankDistractors(verb, triple.tense, triple.subject, random)],
    random,
  );
  return { ...triple, choices, correctAnswer, questionType: "fill_in_the_blank", sentence: slot };
}

// D-02, D-07: embeds the sentence slot (if any) without consuming RNG.
export function toStandardQuestion(
  core: QuestionCore,
  sentences: Sentences | undefined,
): StandardQuestion {
  return {
    ...core,
    questionType: "standard",
    sentence: getSentence(sentences, core.verb, core.tense, core.subject),
  };
}

export function sampleTriples(
  pool: readonly Triple[],
  count: number,
  random: () => number,
): Triple[] {
  if (pool.length < count) {
    throw new InsufficientVerbsError(pool.length, count);
  }
  return shuffle(pool, random).slice(0, count);
}

export function buildQuestion(
  triple: Triple,
  allVerbs: readonly Verb[],
  random: () => number,
): QuestionCore {
  const verb = allVerbs.find((v) => v.verb === triple.verb);
  if (!verb) {
    throw new Error(`Unknown verb "${triple.verb}" not found in provided verb list`);
  }
  const correctAnswer = verb.conjugations[triple.tense][triple.subject];
  const distractors = pickDistractors(verb, triple.tense, triple.subject, allVerbs, random);
  const choices = shuffle([correctAnswer, ...distractors], random);
  return { ...triple, choices, correctAnswer };
}

export function pickDistractors(
  verb: Verb,
  tense: Tense,
  subject: Subject,
  allVerbs: readonly Verb[],
  random: () => number,
): string[] {
  const correctAnswer = verb.conjugations[tense][subject];

  const otherSubjects = SUBJECTS.filter((s) => s !== subject);
  const sameVerbCandidates = [
    ...new Set(otherSubjects.map((s) => verb.conjugations[tense][s])),
  ].filter((form) => form !== correctAnswer);

  const shuffledSameVerb = shuffle(sameVerbCandidates, random);
  const chosen = shuffledSameVerb.slice(0, DISTRACTOR_COUNT);

  // Tier 2: same-verb, same-subject, other-tense forms — the preterite/imperfect
  // pair is prioritized when the question tense is one of that pair (D-01/D-02).
  if (chosen.length < DISTRACTOR_COUNT) {
    const exclude = new Set([correctAnswer, ...chosen]);
    const otherTenses = TENSES.filter((t) => t !== tense);
    const pairedTense = TENSE_PAIRS[tense];
    const orderedTenses = pairedTense
      ? [pairedTense, ...shuffle(otherTenses.filter((t) => t !== pairedTense), random)]
      : shuffle(otherTenses, random);
    const sameVerbWrongTenseForms = [
      ...new Set(orderedTenses.map((t) => verb.conjugations[t][subject])),
    ];
    for (const form of sameVerbWrongTenseForms) {
      if (chosen.length >= DISTRACTOR_COUNT) break;
      if (exclude.has(form)) continue;
      chosen.push(form);
      exclude.add(form);
    }
  }

  // Tier 3: cross-verb fallback, preferring same-conjugation-class verbs
  // (matching infinitive ending) before any other verb (D-04/D-05).
  if (chosen.length < DISTRACTOR_COUNT) {
    const exclude = new Set([correctAnswer, ...chosen]);
    const ownClass = verb.verb.slice(-2);
    const otherVerbs = allVerbs.filter((v) => v.verb !== verb.verb);
    const sameClassVerbs = otherVerbs.filter((v) => v.verb.slice(-2) === ownClass);
    const otherClassVerbs = otherVerbs.filter((v) => v.verb.slice(-2) !== ownClass);
    const orderedForms = [
      ...shuffle(sameClassVerbs, random),
      ...shuffle(otherClassVerbs, random),
    ].map((v) => v.conjugations[tense][subject]);
    for (const form of orderedForms) {
      if (chosen.length >= DISTRACTOR_COUNT) break;
      if (exclude.has(form)) continue;
      chosen.push(form);
      exclude.add(form);
    }
  }

  return chosen;
}

// D-08 specifies \p{L}; an explicit Latin + Latin-1 + Latin Extended-A/B letter class
// is used instead because Hermes Unicode property-escape support is unverified
// (RESEARCH A1) and Jest on Node cannot catch a Hermes gap. It covers every
// Portuguese letter (upper and lower case); equivalence with the property class on
// the fixture is pinned by test. No `u` flag needed.
const NON_LETTER_RUN = /[^A-Za-zÀ-ÖØ-öø-ɏ]+/;

// D-08: case-folded via toLowerCase only (accent-exact, no normalize here; callers
// that compare strings NFC-normalize first, see slotLeaksAnswer).
export function leakTokens(text: string): string[] {
  return text
    .split(NON_LETTER_RUN)
    .filter((t) => t.length > 0)
    .map((t) => t.toLowerCase());
}

// WR-02: NFC for comparison only; the dataset strings are never rewritten. Fails
// open to the raw string because Hermes `normalize` support is unverified (A1),
// matching isNfc in src/sentences/schema.ts.
function nfcForCompare(s: string): string {
  try {
    if (typeof s.normalize !== "function") return s;
    return s.normalize("NFC");
  } catch {
    return s;
  }
}

function containsTokenRun(haystack: readonly string[], needle: readonly string[]): boolean {
  for (let i = 0; i + needle.length <= haystack.length; i++) {
    if (needle.every((tok, j) => haystack[i + j] === tok)) return true;
  }
  return false;
}

// D-08, T-41-05, WR-02: a slot leaks if `before` or `after` contains the correct
// form's token sequence (so hyphenated / multi-word forms are caught), compared
// after NFC so an NFD-encoded sentence or form still matches. before/after are
// checked separately: the blank sits between them, so a run spanning both is not
// visible text. RNG-free.
export function slotLeaksAnswer(slot: SentenceSlot, correctAnswer: string): boolean {
  const answer = leakTokens(nfcForCompare(correctAnswer));
  if (answer.length === 0) return false;
  return [slot.before, slot.after].some((text) =>
    containsTokenRun(leakTokens(nfcForCompare(text)), answer),
  );
}

// D-11, T-41-02: own-property guard so "constructor"/"__proto__" never resolve.
function formCoversTarget(verb: Verb, form: string, tense: Tense, subject: Subject): boolean {
  if (!verb.formIndex) return false;
  if (!Object.prototype.hasOwnProperty.call(verb.formIndex, form)) return false;
  const matches = verb.formIndex[form] ?? [];
  return matches.some((m) => m.tense === tense && m.subject === subject);
}

// D-10: same-verb candidates only, RNG-free, deterministic order.
export function blankDistractorCandidates(
  verb: Verb,
  tense: Tense,
  subject: Subject,
): { sameTense: string[]; otherTense: string[] } {
  const correct = verb.conjugations[tense][subject];
  const ok = (form: string) =>
    form !== correct && !formCoversTarget(verb, form, tense, subject);
  const sameTense = [
    ...new Set(SUBJECTS.filter((s) => s !== subject).map((s) => verb.conjugations[tense][s])),
  ].filter(ok);
  const paired = TENSE_PAIRS[tense];
  const otherTenses = TENSES.filter((t) => t !== tense);
  const ordered = paired
    ? [paired, ...otherTenses.filter((t) => t !== paired)]
    : otherTenses;
  const seen = new Set(sameTense);
  const otherTense: string[] = [];
  for (const t of ordered) {
    const form = verb.conjugations[t][subject];
    if (!ok(form) || seen.has(form)) continue;
    seen.add(form);
    otherTense.push(form);
  }
  return { sameTense, otherTense };
}

// D-08..D-11, QMIX-04: returns the slot when the triple can be a blank question.
// Tied forms are not rejected (D-09). No RNG.
export function isBlankEligible(
  triple: Triple,
  verb: Verb,
  sentences: Sentences,
): SentenceSlot | undefined {
  const slot = getSentence(sentences, triple.verb, triple.tense, triple.subject);
  if (!slot) return undefined;
  if (slotLeaksAnswer(slot, verb.conjugations[triple.tense][triple.subject])) return undefined;
  const { sameTense, otherTense } = blankDistractorCandidates(verb, triple.tense, triple.subject);
  if (sameTense.length + otherTense.length < DISTRACTOR_COUNT) return undefined;
  return slot;
}

// D-10: same-verb distractors only; call on eligible slots.
export function pickBlankDistractors(
  verb: Verb,
  tense: Tense,
  subject: Subject,
  random: () => number,
): string[] {
  const { sameTense, otherTense } = blankDistractorCandidates(verb, tense, subject);
  const chosen = shuffle(sameTense, random).slice(0, DISTRACTOR_COUNT);
  if (chosen.length < DISTRACTOR_COUNT) {
    const paired = TENSE_PAIRS[tense];
    const pairedForm = paired ? verb.conjugations[paired][subject] : undefined;
    const first = pairedForm !== undefined && otherTense.includes(pairedForm) ? [pairedForm] : [];
    const rest = otherTense.filter((f) => !first.includes(f));
    for (const form of [...first, ...shuffle(rest, random)]) {
      if (chosen.length >= DISTRACTOR_COUNT) break;
      chosen.push(form);
    }
  }
  if (chosen.length < DISTRACTOR_COUNT) {
    throw new Error(
      `Not enough same-verb distractors for "${verb.verb}" ${tense} ${subject}`,
    );
  }
  return chosen;
}
