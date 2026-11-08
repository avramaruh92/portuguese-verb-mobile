---
phase: 41-question-engine-mix
reviewed: 2026-11-08T00:00:00Z
depth: standard
files_reviewed: 9
files_reviewed_list:
  - src/quiz/engine.ts
  - src/quiz/types.ts
  - src/store/useQuizStore.ts
  - __tests__/quiz-engine-golden.test.ts
  - __tests__/quiz-engine-mix.test.ts
  - __tests__/quiz-scoring.test.ts
  - __tests__/quiz-share.test.ts
  - __tests__/useQuizStore-snapshot.test.ts
  - __tests__/useQuizStore.test.ts
findings:
  critical: 0
  warning: 2
  info: 5
  total: 7
status: issues_found
---

# Phase 41: Code Review Report

**Reviewed:** 2026-11-08
**Depth:** standard
**Files Reviewed:** 9
**Status:** issues_found

## Summary

I reviewed the Phase 41 mix engine: the `Question` union, `selectQuizTriples`, blank eligibility (leak check, same-verb distractors, formIndex guard), `pickBlankDistractors`, threading `sentences` through `startQuiz`, and the golden, mix, scoring, share and store tests. `tsc --noEmit` passes, and `jest` passes (29 suites, 458 tests).

I traced the legacy-path RNG parity (D-02), the up-front `InsufficientVerbsError` (D-01), the eligibility/picker consistency (`isBlankEligible` and `pickBlankDistractors` share `blankDistractorCandidates`, so the picker's `throw` can't be reached for an eligible slot), tied-form dedupe (D-09), and the own-property guard in `formCoversTarget`. All of them hold.

I found no blockers. There are two robustness gaps:
- The mix path assumes triples in the pool are unique, but nothing guarantees that.
- The D-08 leak guard fails open on exactly the kind of future content it exists to catch.

## Warnings

### WR-01: Mix path can return fewer than 10 questions when the pool has duplicate triples

**File:** `src/quiz/engine.ts:41-49, 115-118`
**Issue:** `validateDataset` (`src/dataset/validate.ts`) does not enforce unique verb names, so a remote payload that repeats a verb produces repeated triples in `pool`.

The up-front check on line 47 counts raw entries, not unique triples. `selectQuizTriples` then removes *every* copy of each chosen blank from `rest` (line 116, filtering by key), so `rest` can end up with fewer than `10 - blanks.length` items. `slice` silently returns a short array.

Example: `verbs = [A, A]` with one tense gives a pool of 12. All 12 are eligible, so 5 blanks are chosen and 10 entries are removed. That leaves `rest.length === 2`, and the session has 7 questions. The legacy path would return 10 (with duplicates) for the same input.

The comment on line 117 ("rest always has enough triples") is false under this input. Duplicate names also make the two lookups disagree: lines 55/68 use a `Map`, where the last entry wins, while `buildQuestion` uses `find`, where the first wins. With divergent conjugations, a blank's `correctAnswer` would come from a different `Verb` object than a standard question on the same verb.

**Fix:** Dedupe the pool by `tripleKey` before the length check, or reject duplicate verb names at validation. Either way, make the invariant explicit:
```ts
const seen = new Set<string>();
const pool = rawPool.filter((t) => {
  const k = tripleKey(t);
  if (seen.has(k)) return false;
  seen.add(k);
  return true;
});
```
(If the dedupe changes legacy output for duplicate input, put the dedupe in `validateDataset` instead. Add a `superRefine` there for unique `verb` names, so the golden path is untouched.)

### WR-02: Leak check (D-08) fails open for correct forms that aren't one letter-token, or that differ in Unicode normalization

**File:** `src/quiz/engine.ts:240-254`
**Issue:** `slotLeaksAnswer` tokenizes `before`/`after` on non-letters, then compares each token to the *whole* `correctAnswer.toLowerCase()`. Two cases slip through:
- A correct form that contains a non-letter (a clitic or hyphenated form such as `"lembra-se"`, or a two-word form) can never equal a single token. The slot is always treated as non-leaking, even when the sentence contains the form verbatim.
- If the content arrives NFD-encoded (`e` + U+0301 instead of `é`), the combining mark is outside `NON_LETTER_RUN`'s letter class. It splits `"está"` into `"esta"`, so a real leak of `está` is missed.

The fixture has neither case today (checked: no non-letter characters in any form, and 0 non-NFC forms or slots). But CONTEXT says D-08 is "a guard against future content", and these are the plausible future shapes. A missed leak shows the answer next to the blank.

**Fix:** Tokenize the correct answer the same way and check for its token sequence. Also NFC-normalize both sides for the *comparison only* (the stored strings are untouched, so the no-normalize rule for the dataset still holds):
```ts
export function slotLeaksAnswer(slot: SentenceSlot, correctAnswer: string): boolean {
  const norm = (s: string) => s.normalize("NFC");
  const answer = leakTokens(norm(correctAnswer));
  if (answer.length === 0) return false;
  const hay = [leakTokens(norm(slot.before)), leakTokens(norm(slot.after))];
  return hay.some((toks) =>
    toks.some((_, i) => answer.every((a, j) => toks[i + j] === a)),
  );
}
```
Add tests for a hyphenated correct form and an NFD sentence.

## Info

### IN-01: `verbByName` map built twice in `generate`

**File:** `src/quiz/engine.ts:55, 68`
**Issue:** The same `Map` is built inside the `if (sentences)` block and again in the mix branch.
**Fix:** Build it once before line 54 and reuse it.

### IN-02: Store `sentences` field is now production-dead state, and its WR-02 comment is stale

**File:** `src/store/useQuizStore.ts:26-30, 93-97`
**Issue:** Per D-14, screens read only `question.sentence`, so `sentences` in the store exists only for the Phase 40 tests. The error-branch comment "Phase 41 reads sentences" (line 94) is now inaccurate, because Phase 41 reads the per-question embed, not the store field.
**Fix:** Update the comment, and track removing the field once the Phase 40 tests are migrated to assert on `question.sentence`.

### IN-03: `selectQuizTriples` is exported but does not enforce `eligible ⊆ pool`

**File:** `src/quiz/engine.ts:91-120`
**Issue:** The function is public, but if a caller passes eligible triples that aren't in `pool`, the blanks can include out-of-filter triples. `generate` upholds the invariant, but the exported API doesn't document or check it.
**Fix:** Add a one-line comment stating the precondition, or filter `eligible` against the pool keys.

### IN-04: Store embedding test does not assert D-07 for standard questions

**File:** `__tests__/useQuizStore.test.ts` (new `per-question sentence embedding` block)
**Issue:** The loop checks `q.sentence === getSentence(...)` only for blank questions. For standard questions it checks only that the `sentence` key exists, so a regression that drops sentences from standard questions in the store path would pass. `quiz-engine-mix.test.ts` covers this at engine level, but not through `startQuiz`.
**Fix:** Assert `expect(q.sentence).toBe(getSentence(sentences, q.verb, q.tense, q.subject))` for every question.

### IN-05: Tied-form test title claims "without calling random" but nothing checks it

**File:** `__tests__/quiz-engine-mix.test.ts:125-140`
**Issue:** `isBlankEligible` takes no RNG, so the claim is true by signature, but the test title implies a check that isn't there. The degradation test's `toBeLessThanOrEqual(2)` loop (line 340) is also weaker than the exact-count assertion made right after it for seed 1 only.
**Fix:** Drop the RNG wording from the title, and assert the exact eligible count inside the seed loop.

---

_Reviewed: 2026-11-08_
_Reviewer: Claude (gsd-code-reviewer)_
_Depth: standard_
