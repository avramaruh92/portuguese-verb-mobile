---
phase: 41-question-engine-mix
plan: 04
subsystem: quiz-store
tags: [store, sentences, snapshot]
requires: [41-03]
provides:
  - startQuiz threads snapshotted sentences into generate()
key-files:
  modified: [src/store/useQuizStore.ts, __tests__/useQuizStore.test.ts, __tests__/useQuizStore-snapshot.test.ts]
key-decisions:
  - "Store sentences field kept for Phase 40 snapshot tests; screens read only question.sentence"
requirements-completed: [SENT-03, QMIX-01, QMIX-03]
duration: 8min
completed: 2026-11-08
---

# Phase 41 Plan 04: Store Sentence Threading Summary

startQuiz now calls `generate(options, undefined, verbs, sentences)` from the same resolveVerbs() destructure, so each question embeds its own sentence and stays frozen across a mid-quiz background refresh.

## Commits
- see git log: feat(41-04) store change and tests

## Tests
- Fixture-backed test: 5 fill_in_the_blank questions each toBe getSentence(...); local fallback is all-standard.
- Snapshot test: local session questions unchanged after refresh; next session has one beber/present_indicative/eu blank with the remote slot. beber appended to remoteVerbs if absent.
- npm test (29 suites, 458 pass), typecheck, lint clean. D-15 files (scoring, share, results) unchanged.

## Deviations from Plan
None. No narrowing needed in app/quiz.tsx or app/results.tsx.

## Self-Check: PASSED
