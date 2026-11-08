---
phase: 41-question-engine-mix
fixed_at: 2026-11-08T00:00:00Z
review_path: .planning/phases/41-question-engine-mix/41-REVIEW.md
iteration: 2
findings_in_scope: 7
fixed: 7
skipped: 0
status: all_fixed
---

# Phase 41: Code Review Fix Report

**Fixed at:** 2026-11-08
**Source review:** .planning/phases/41-question-engine-mix/41-REVIEW.md
**Iteration:** 2

**Summary:**
- Findings in scope: 7 (WR-01, WR-02 fixed in iteration 1; IN-01..IN-05 fixed in iteration 2)
- Fixed: 7
- Skipped: 0

Before each commit, `npm run typecheck`, `npm run lint` and `npm test` all passed with no errors. The final run had 29 suites and 465 tests. `__tests__/fixtures/quiz-golden-legacy.json` and `__tests__/quiz-engine-golden.test.ts` were not modified, and golden expectations did not change. The engine change in iteration 2 (IN-01) only moves a Map construction, so RNG consumption and output on the legacy and zero-eligible paths are unchanged.

## Fixed Issues

### WR-01: Mix path can return fewer than 10 questions when the pool has duplicate triples

**Files modified:** `src/dataset/validate.ts`, `src/quiz/engine.ts`, `__tests__/dataset.test.ts`, `__tests__/dataset-remote.test.ts`
**Commit:** c517e08
**Applied fix:**
- **Validation:** `validateDataset` now rejects repeated `verb` names. It records the first index for each name among schema-valid entries and adds the error `verbs[i]: verb: duplicate verb name "x" (first at verbs[j])`. A remote payload that contains duplicates now fails validation and falls back to the local dataset, the same as any other invalid payload.
- **Engine:** the engine was not deduped, so the golden path and RNG call counts are unchanged.
- **Comment:** the false "rest always has enough triples" comment in `selectQuizTriples` now states the real precondition (the pool's triples are unique).
- **Tests:** new tests check that a duplicate name is rejected with the exact error, that distinct names still pass, and that `fetchRemoteVerbs` rejects a `[falar, falar]` payload.
- **Existing data:** the bundled 50-verb dataset and the contract fixtures still pass validation (their existing tests pass).

### WR-02: Leak check (D-08) fails open for correct forms that aren't one letter-token, or that differ in Unicode normalization

**Files modified:** `src/quiz/engine.ts`, `__tests__/quiz-engine-mix.test.ts`
**Commit:** 034fedc
**Status:** fixed: requires human verification (logic change)
**Applied fix:**
- **Matching:** `slotLeaksAnswer` now splits the correct form into tokens with `leakTokens` and looks for that exact token sequence in `before` and in `after`. The two sides are checked separately because the blank sits between them, so a sequence spanning both is not visible text.
- **Normalization:** both sides go through a new `nfcForCompare` helper for the comparison only. If `normalize` is missing or throws, it falls back to the raw string, the same way `isNfc` in `src/sentences/schema.ts` does. Dataset strings are never rewritten, and the check does not use the RNG.
- **Tests:** new tests cover a hyphenated clitic form (`lembra-se`), including cases where the tokens are present but not adjacent. They also cover a two-word form (`hei de`), an NFD sentence and an NFD answer (matching stays accent-exact), and check that the slot strings are not changed.
- **Existing tests:** the accent-exact test and the "zero leaks across all fixture slots" test still pass.

### IN-01: `verbByName` map built twice in `generate`

**Files modified:** `src/quiz/engine.ts`
**Commit:** 5283c53
**Applied fix:** `verbByName` is now built once, before the `if (sentences)` eligibility block, and reused by blank construction in the mix branch. Building a `Map` consumes no RNG, so the legacy and zero-eligible paths are byte-identical (golden test passes unchanged).

### IN-02: Store `sentences` field is now production-dead state, and its WR-02 comment is stale

**Files modified:** `src/store/useQuizStore.ts`
**Commit:** f531eef
**Applied fix:** Comment-only. The error-branch comment no longer says "Phase 41 reads sentences"; it now cites WR-02 and SENT-03 and says screens read `question.sentence`, not this field. The `sentences` store field was kept: SENT-03 requires `startQuiz` to snapshot it and `reset()`/error to clear it, and `__tests__/useQuizStore.test.ts` asserts that. Removing it would be a contract change, which should be its own tracked decision (the field's declaration comment already notes it is kept for the snapshot tests).

### IN-03: `selectQuizTriples` is exported but does not enforce `eligible ⊆ pool`

**Files modified:** `src/quiz/engine.ts`
**Commit:** e5a3c1e
**Applied fix:** Added a `//` comment above `selectQuizTriples` stating the precondition (every `eligible` triple is in `pool`), that it is not checked, that `generate()` upholds it, and what goes wrong if it is violated. No runtime guard was added, so RNG consumption cannot change.

### IN-04: Store embedding test does not assert D-07 for standard questions

**Files modified:** `__tests__/useQuizStore.test.ts`
**Commit:** 56f65b0
**Applied fix:** The `per-question sentence embedding` test now asserts `q.sentence === getSentence(sentences, q.verb, q.tense, q.subject)` for every question, not only blanks, and asserts there are 5 standard questions. I checked that it is not vacuous: temporarily making `toStandardQuestion` drop the sentence made this test fail (change reverted, never committed).

### IN-05: Tied-form test title claims "without calling random" but nothing checks it

**Files modified:** `__tests__/quiz-engine-mix.test.ts`
**Commit:** 4efa9ba
**Applied fix:**
- **Tied-form test:** `isBlankEligible` takes no RNG parameter, so there is no injected random to count. The test now spies on `Math.random` with a throwing implementation, asserts it was not called, and restores it in `finally`. The title now says "without calling Math.random".
- **Degradation test:** the eligible count is computed first and asserted to be exactly 2. Inside the 20-seed loop, the test now asserts the exact blank count instead of `toBeLessThanOrEqual(2)`, replacing the separate seed-1-only check.

---

_Fixed: 2026-11-08_
_Fixer: Claude (gsd-code-fixer)_
_Iteration: 2_
