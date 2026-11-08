---
phase: 41-question-engine-mix
plan: 03
subsystem: quiz-engine
tags: [mix, blank-first-selection, golden, property-tests]
requires: [41-02]
provides:
  - selectQuizTriples, toBlankQuestion, mix branch in generate()
  - zero-eligible golden cases proving legacy fall-through
affects: []
key-files:
  modified: [src/quiz/engine.ts, __tests__/quiz-engine-mix.test.ts, __tests__/quiz-engine-golden.test.ts]
key-decisions:
  - "Eligibility computed RNG-free over the filtered pool; mix branch entered only when eligible > 0, otherwise the untouched legacy path runs (golden-identical, same RNG count)"
  - "RNG order: selectQuizTriples, blank choices, standard choices, final shuffle"
requirements-completed: [QMIX-01, QMIX-02, QMIX-03, QMIX-04, QMIX-05, QMIX-06, SENT-03]
duration: 15min
completed: 2026-11-08
---

# Phase 41 Plan 03: Blank-First Mix Summary

generate() now produces 5 fill_in_the_blank (distinct verbs first, relaxed fill) plus standards from the remainder, shuffled; with 1-4 eligible slots it degrades to fewer blanks, and with zero eligible (or no sentences) output and RNG count equal the frozen golden.

## Commits
- ccc7b8c: feat(41-03): selectQuizTriples and mix branch (Task 1, with 200-seed x 3 option-set property tests, degradation, scoring 10/10)
- aeeddbb: test(41-03): zero-eligible golden cases (18 leak-injected + 12 out-of-filter), replacing the interim 41-02 threading test

## Deviations from Plan
None. The interim golden test (fixture-A-seed1 with full sentences) failed after Task 1 as anticipated, and was replaced in Task 2; Task 1 commit therefore left that one test red until aeeddbb.

## Verification
npm test (455 pass), typecheck, lint clean. quiz-golden-legacy.json untouched.

## Self-Check: PASSED
