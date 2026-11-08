---
phase: 41-question-engine-mix
verified: 2026-11-08T00:00:00Z
status: passed
score: 6/6 must-haves verified
overrides_applied: 0
---

# Phase 41: Question Engine & Mix Verification Report

**Phase Goal:** Quiz generation produces a 10-question mix of up to 5 fill-in-the-blank and standard questions when sentences exist, and is unchanged when they do not.
**Status:** passed. **Re-verification:** No.

## Observable Truths (ROADMAP success criteria)

| # | Truth | Status | Evidence |
|---|-------|--------|----------|
| 1 | 10 questions, up to 5 blanks, random order, tense and mode respected, no repeated triple | VERIFIED | `generate()` in `src/quiz/engine.ts` builds the pool from verb-mode and tense filters. `selectQuizTriples` takes `min(5, eligible)` blanks, and standards come from `pool` minus the taken keys. A final `shuffle` randomizes order. Mix tests (`quiz-engine-mix.test.ts`) pass. |
| 2 | `sentences` undefined gives output identical to the golden; fewer than 5 eligible fills with standards; no new error | VERIFIED | The legacy path (`sampleTriples`, then `buildQuestion`) is untouched. The golden fixture was frozen from HEAD 184d5f1 and `quiz-engine-golden.test.ts` passes. With zero eligible slots it falls through to legacy. Test "2 eligible slots -> 2 blanks + 8 standards, no throw" passes. `InsufficientVerbsError` is raised up front with the same values. |
| 3 | Blank has 4 distinct same-verb options, one correct, no distractor also valid | VERIFIED | `toBlankQuestion` and `pickBlankDistractors` use `blankDistractorCandidates`, which is shared with `isBlankEligible`. The `formIndex` guard uses own-property checks, tied forms are deduped, and the leak check is in place. Tests cover these. |
| 4 | Blanks spread across verbs, relaxing only to reach the target | VERIFIED | `selectQuizTriples` does a distinct-verb pass, then a relaxed fill only while below `blankCount`. Tests "5 distinct-verb blanks" and "8 triples on 3 verbs -> 5 blanks" pass. |
| 5 | Score, share and Results identical for both types, pinned by tests | VERIFIED | `scoring.ts` and `share.ts` are untouched. `quiz-scoring.test.ts` and `quiz-share.test.ts` pin both question types. |
| 6 | Each question embeds its own sentence, with no cache read after `startQuiz` | VERIFIED | `BlankQuestion.sentence` is required and `StandardQuestion.sentence` is `SentenceSlot \| undefined`. `toStandardQuestion` embeds via `getSentence`. `startQuiz` passes the snapshotted `sentences` into `generate` (`useQuizStore.ts:66-68`). |

**Score:** 6/6

## Requirements Coverage

| Requirement | Source Plans | Status | Evidence |
|---|---|---|---|
| QMIX-01 | 41-03, 41-04 | SATISFIED | Truth 1. |
| QMIX-02 | 41-03 (all requirements declared) | SATISFIED | Truth 1. Pool filtering by `verbMode` and `tenses` is shared with the legacy path. |
| QMIX-03 | 41-01, 02, 03, 04 | SATISFIED | Truth 2. Golden test and no-error behavior. |
| QMIX-04 | 41-02, 41-03 | SATISFIED | Truth 3. |
| QMIX-05 | 41-03 | SATISFIED | Truth 4. |
| QMIX-06 | 41-02, 41-03 | SATISFIED | Truth 5. |
| SENT-03 (embedding half) | 41-02, 03, 04 | SATISFIED | Truth 6. |

All 6 QMIX IDs appear in plan frontmatter and in REQUIREMENTS.md. None are orphaned. The checkboxes were confirmed independently from code and tests, not from the checked state.

## Spot-checks

- `npx jest`: 29 suites, 458 tests, all pass.
- `npx tsc --noEmit`: clean.

## Advisory Review Warnings

- **WR-01 (duplicate verb names give a short session):** Out-of-scope hardening, not a must-have break. It needs a payload with repeated verb names, which `validateDataset` does not reject. The backend contract and the fixture have unique verbs, and the legacy path has the same dataset-validity assumption. Recommend a follow-up that adds a unique-verb check in `validateDataset` or dedupes the pool by triple key. Do not do this in a way that changes the golden output.
- **WR-02 (leak-check tokenization):** Out-of-scope hardening. The leak check meets QMIX-04 for the current content. The fixture has no hyphenated or multi-token forms and no NFD strings, and a test pins zero leaks. Hardening for future content (token-sequence match, NFC normalization for comparison) is worth a backlog item.

Neither warning violates a stated success criterion. Both are logged as advisory, not as gaps.

## Anti-patterns

No TBD, FIXME or XXX markers were found in the reviewed phase files. The 41-REVIEW.md Info items (IN-01 to IN-05) are non-blocking.

## Human Verification

None. This phase is pure logic with no UI changes, and the tests cover it.

---
_Verified: 2026-11-08_
_Verifier: Claude (gsd-verifier)_
