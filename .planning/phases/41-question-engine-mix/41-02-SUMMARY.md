---
phase: 41-question-engine-mix
plan: 02
subsystem: quiz-engine
tags: [discriminated-union, blank-eligibility, leak-check, distractors]
requires: [41-01]
provides:
  - Question = StandardQuestion | BlankQuestion union with required sentence key
  - generate(options, random, verbs, sentences?) on unchanged legacy path
  - leakTokens, slotLeaksAnswer, blankDistractorCandidates, isBlankEligible, pickBlankDistractors, toStandardQuestion
affects: [41-03]
key-files:
  created: [__tests__/quiz-engine-mix.test.ts]
  modified: [src/quiz/types.ts, src/quiz/engine.ts, __tests__/quiz-engine-golden.test.ts, __tests__/quiz-scoring.test.ts, __tests__/quiz-share.test.ts]
key-decisions:
  - "Explicit Latin letter class instead of \\p{L} (Hermes support unverified); equivalence pinned on all 1,200 fixture slots"
  - "Same-verb-only blank distractors with paired-tense priority; formIndex guarded by hasOwnProperty"
requirements-completed: [QMIX-04, QMIX-06, SENT-03]
duration: 15min
completed: 2026-11-08
---

# Phase 41 Plan 02: Question Union and Blank Eligibility Summary

Question discriminated union, sentences threaded through generate() on the byte-identical legacy path (golden green, RNG counts unchanged), and RNG-free blank eligibility helpers plus same-verb pickBlankDistractors; scoring/share parity pinned without editing those files.

## Commits
- ff6532d: feat(41-02): union, sentences param, helpers, parity tests (Task 1; also contained the Task 2 engine helpers)
- 6b7a822, 15e01bc: test(41-02): mix tests (blank eligibility/distractors) and a type fix

## Deviations from Plan
- Task 2 engine helpers were written in the Task 1 commit (same file, written together); their tests landed in the later commits. No behavior difference.
- 6b7a822 was committed with a typecheck error in the test; fixed in 15e01bc.

## Requirements
QMIX-03 was already marked in 41-01. QMIX-01/02/05 (mix behaviour in generate) land in 41-03 and are not marked.

## Verification
npm test (415 pass), typecheck, lint clean. scoring.ts, share.ts, random.ts, app/results.tsx untouched.

## Self-Check: PASSED
