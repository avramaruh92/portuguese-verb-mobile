---
phase: 41-question-engine-mix
fixed_at: 2026-11-08T00:00:00Z
review_path: .planning/phases/41-question-engine-mix/41-REVIEW.md
iteration: 1
findings_in_scope: 2
fixed: 2
skipped: 0
status: all_fixed
---

# Phase 41: Code Review Fix Report

**Fixed at:** 2026-11-08
**Source review:** .planning/phases/41-question-engine-mix/41-REVIEW.md
**Iteration:** 1

**Summary:**
- Findings in scope: 2 (WR-01, WR-02; Info items out of scope)
- Fixed: 2
- Skipped: 0

Before each commit, `npm run typecheck`, `npm run lint` and `npm test` all passed with no errors. The final run had 29 suites and 465 tests. `__tests__/fixtures/quiz-golden-legacy.json` and `__tests__/quiz-engine-golden.test.ts` were not modified. The engine's legacy and zero-eligible paths were not changed.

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

---

_Fixed: 2026-11-08_
_Fixer: Claude (gsd-code-fixer)_
_Iteration: 1_
