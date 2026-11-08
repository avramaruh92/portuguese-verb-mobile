# Phase 41: Question Engine & Mix - Pattern Map

**Mapped:** 2026-11-08
**Files analyzed:** 8 (3 src modified, 1 test fix, 4 new/extended tests)
**Analogs found:** 8 / 8

## File Classification

| New/Modified File | Role | Data Flow | Closest Analog | Match Quality |
|---|---|---|---|---|
| `src/quiz/types.ts` (modify: union) | model | transform | itself; `learning: LearningContent \| undefined` precedent in `src/store/useQuizStore.ts` | exact |
| `src/quiz/engine.ts` (modify: `generate`, add `selectQuizTriples`, `isBlankEligible`, `pickBlankDistractors`, leak tokens, `makeQuestion`) | service (pure) | transform / batch | `src/quiz/engine.ts` `pickDistractors`/`sampleTriples`/`buildQuestion` | exact |
| `src/store/useQuizStore.ts` (modify line 67) | store | request-response | itself | exact |
| `__tests__/quiz-scoring.test.ts` (fix `buildSession`, add mixed case) | test | transform | itself | exact |
| `__tests__/quiz-engine-golden.test.ts` + `__tests__/fixtures/quiz-golden-legacy.json` (new) | test | transform | `__tests__/quiz-engine.test.ts` (`mockRandom`) | role-match |
| `__tests__/quiz-engine-mix.test.ts` (new) | test | transform | `__tests__/quiz-engine.test.ts` (`allCollisionVerb`, `mockRandom`) | role-match |
| `__tests__/useQuizStore.test.ts`, `useQuizStore-snapshot.test.ts` (extend) | test | request-response | themselves | exact |
| `app/quiz.tsx`, `app/results.tsx` | component | request-response | none expected to change; run `npm run typecheck` | n/a |

## Pattern Assignments

### `src/quiz/types.ts` (model)

**Analog:** current file (lines 1-12) plus `Sentences` types.

Current:
```typescript
import type { Tense, Subject } from "../dataset/types";
export interface Triple { verb: string; tense: Tense; subject: Subject; }
export interface Question extends Triple { choices: string[]; correctAnswer: string; }
```
Change to (type-only import of `SentenceSlot` from `../sentences/types`; cycle-safe):
```typescript
import type { SentenceSlot } from "../sentences/types";
export interface QuestionCore extends Triple { choices: string[]; correctAnswer: string }
export interface StandardQuestion extends QuestionCore { questionType: "standard"; sentence: SentenceSlot | undefined }
export interface BlankQuestion extends QuestionCore { questionType: "fill_in_the_blank"; sentence: SentenceSlot }
export type Question = StandardQuestion | BlankQuestion;
```
Keep `InsufficientVerbsError` (lines 25-35) unchanged. Use `interface` for extended shapes and `type` for the union (CONVENTIONS).

### `src/quiz/engine.ts` (pure service, transform)

**Analog:** itself. The legacy path must stay byte-identical.

**Imports/signature pattern** (lines 1-23): trailing injected params with production defaults:
```typescript
export function generate(
  options: GenerateOptions,
  random: () => number = Math.random,
  verbs: Verb[] = localVerbs,
  sentences?: Sentences,   // new 4th trailing param
): QuizSession {
```
Add `import { getSentence } from "../sentences/lookup"; import type { Sentences } from "../sentences/types";`. Pool construction (lines 24-33) is unchanged. Insert the up-front D-01 throw after it:
`if (pool.length < QUESTIONS_PER_SESSION) throw new InsufficientVerbsError(pool.length, QUESTIONS_PER_SESSION);`

**Legacy path to preserve (lines 34-36); the order of RNG calls must not change:**
```typescript
const sampled = sampleTriples(pool, QUESTIONS_PER_SESSION, random);
const questions = sampled.map((triple) => buildQuestion(triple, eligibleVerbs, random));
```
Wrap each result: `{ ...buildQuestion(t, eligibleVerbs, random), questionType: "standard", sentence: getSentence(sentences, t.verb, t.tense, t.subject) }`. `buildQuestion` stays returning `QuestionCore` (`{ ...triple, choices, correctAnswer }`, line 62), so about 20 existing assertions keep passing. Do not touch `pickDistractors`, `sampleTriples` or `shuffle`.

**Eligibility must be RNG-free.** Compute `eligibleBlanks = sentences ? pool.filter(isBlankEligible) : []`. If it is empty, fall through to legacy.

**Candidate-gathering pattern for `pickBlankDistractors`** (copy the dedupe style from `pickDistractors` lines 74-100):
```typescript
const otherSubjects = SUBJECTS.filter((s) => s !== subject);
const sameVerbCandidates = [
  ...new Set(otherSubjects.map((s) => verb.conjugations[tense][s])),
].filter((form) => form !== correctAnswer);
// tier 2
const exclude = new Set([correctAnswer, ...chosen]);
const pairedTense = TENSE_PAIRS[tense];
const orderedTenses = pairedTense
  ? [pairedTense, ...shuffle(otherTenses.filter((t) => t !== pairedTense), random)]
  : shuffle(otherTenses, random);
for (const form of sameVerbWrongTenseForms) {
  if (chosen.length >= DISTRACTOR_COUNT) break;
  if (exclude.has(form)) continue;
  chosen.push(form); exclude.add(form);
}
```
Rules for the blank version:
- No tier 3. Fewer than 3 distinct forms means the slot is ineligible.
- For the eligibility check, build the candidate list deterministically (same order, no shuffle). For the real pick, shuffle within tiers.
- D-11 guard: if `verb.formIndex`, reject a candidate whose entry (looked up with `Object.prototype.hasOwnProperty.call`) contains `{tense, subject}`.
- `TENSE_PAIRS` is a private const in `engine.ts`. Keeping the new code in the same file avoids exporting it.

**Choices build** (line 61): `shuffle([correctAnswer, ...distractors], random)`. A blank question's `correctAnswer` is the bare form `verb.conjugations[tense][subject]`.

**Selection (D-03/D-05):**
- Shuffle eligible triples once, take the first unseen verb per pass, then fill from leftovers up to `blankCount = min(5, eligible.length)`.
- Remove the blank triples from the pool using a `Set` of `${verb}|${tense}|${subject}` keys.
- `shuffle(rest, random).slice(0, 10 - blankCount)` then `buildQuestion` for the standards.
- Final `shuffle(all10, random)`.

**Leak tokenizer** (D-08):
```typescript
const tokens = (s: string) => s.split(/[^\p{L}]+/u).filter(Boolean).map((t) => t.toLowerCase());
tokens(slot.before + " " + slot.after).includes(correct.toLowerCase());
```
Hermes `\p{L}` support is unverified (A1). Either verify on a device or use an explicit Latin plus accents class (see RESEARCH Open Question 1). Flag it to the user if \p{L} is kept literally.

**noUncheckedIndexedAccess:** use `!` only with a `// noUncheckedIndexedAccess-safe: <invariant>` comment, or `?? default`.

**Error handling:** `throw new Error(\`Unknown verb "..."\`)` when the verb is not found, as in `buildQuestion` lines 55-58.

### `src/sentences/lookup.ts` (use, do not modify)
Always access sentences via `getSentence(sentences, verb, tense, subject)` (lines 7-20). It is own-property safe and handles an undefined `sentences`. Never index `sentences.verbs[...]` directly.

### `src/store/useQuizStore.ts`
Line 67: `const session = generate(options, undefined, verbs);` becomes `generate(options, undefined, verbs, sentences);`. `sentences` is already destructured from `resolveVerbs()` on line 65 and stored on line 78. Leave the store field and the Phase 40 tests alone. The `InsufficientVerbsError` catch path is unchanged.

### `__tests__/quiz-scoring.test.ts` (test fix)
`buildSession` (lines 4-14) builds `Question` literals. Typecheck fails without the new keys:
```typescript
questions: correctAnswers.map((correctAnswer, i) => ({
  questionType: "standard" as const,
  sentence: undefined,
  verb: `verb${i}`, tense: "present_indicative", subject: "eu",
  choices: [correctAnswer, "wrong1", "wrong2", "wrong3"], correctAnswer,
})),
```
Add a case that mixes `fill_in_the_blank` questions (with a slot) and asserts the same `score()` result (D-15). Check `__tests__/quiz-share.test.ts` for the same literal pattern.

### `__tests__/quiz-engine-golden.test.ts` (new)
**Analog:** `__tests__/quiz-engine.test.ts` lines 1-10, the `mockRandom(sequence)` helper using `sequence[i++ % sequence.length]!`. Imports there are `generate, ...` from `../src/quiz/engine`, `verbs` from `../src/dataset/verbs`, and types.
- Capture the frozen output from HEAD, before the engine edit, with a seeded mulberry32 over several option sets. Store it in `__tests__/fixtures/quiz-golden-legacy.json`.
- Cases: sentences `undefined`, and sentences with zero eligible slots.
- Strip `questionType` and `sentence`, then `toEqual` the frozen JSON.
- Assert that the number of `random()` calls matches the frozen count.
- Use `toStrictEqual` or `"sentence" in q` to pin the required key (D-13).

### `__tests__/quiz-engine-mix.test.ts` (new)
**Analogs in `quiz-engine.test.ts`:**
- Line ~296: the pool-under-10 throw pattern, which is 1 irregular verb and 1 tense, giving 6 slots.
- Line ~588: the `allCollisionVerb(name, correctForm)` helper for distractor-shortage cases.
- Fixture loading: copy from `__tests__/contract-fixture-v1.2.test.ts`, which loads `__tests__/fixtures/content-verbs-v1.2.sample.json` and runs `parseSentences(fixture.sentences)`.
- Clone and trim the fixture for 0, 2 and many eligible slots, for fewer than 5 verbs, and for leak cases.
- Property loop over about 200 seeds: 10 questions, no duplicate triple keys, blanks have 4 distinct same-verb choices with exactly one correct, and 5 distinct blank verbs when at least 5 verbs are eligible.

### `__tests__/useQuizStore*.test.ts` (extend)
Follow the existing snapshot pattern in `useQuizStore-snapshot.test.ts`. Assert that the end state has `fill_in_the_blank` questions whose `sentence` deep-equals the slot, and that they are unchanged after a later refresh.

## Shared Patterns

### Injected RNG / determinism
**Source:** `src/quiz/random.ts` `shuffle(items, random)` (non-mutating Fisher-Yates, `len-1` calls). **Apply to:** all new engine code. Never call `Math.random` directly.

### Result handling
**Source:** `InsufficientVerbsError` in `src/quiz/types.ts`. The store converts it to `errorMessage` and rethrows everything else. No `console.*` anywhere.

### Style
Named exports only, no barrels, relative imports without extensions, `import type` for types, union string literals instead of enums, and Phase/decision IDs in comments (D-xx, QMIX-xx).

## No Analog Found
None. Seeded-RNG helper (mulberry32) does not exist in the repo and must be defined in the new test files. The Hermes `\p{L}` check has no analog and needs a device check or a fallback.

## Metadata
**Analog search scope:** `src/quiz`, `src/sentences`, `src/store`, `__tests__`
**Files scanned:** 7 read in full or in part
**Pattern extraction date:** 2026-11-08
