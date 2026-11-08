---
phase: 40-sentences-data-plumbing-contract
plan: 06
subsystem: store
tags: [zustand, snapshot, gap-closure]
requires: []
provides:
  - "startQuiz InsufficientVerbsError path clears verbs/learning/sentences/source"
  - "store + real source.ts refresh integration test"
affects: [phase-41]
key-files:
  modified:
    - src/store/useQuizStore.ts
    - __tests__/useQuizStore.test.ts
  created:
    - __tests__/useQuizStore-snapshot.test.ts
decisions:
  - "Clear the snapshot on the error path rather than re-snapshotting: no session exists, so no snapshot should"
metrics:
  completed: 2026-11-08
---

# Phase 40 Plan 06: Snapshot gap closure Summary

Closes WR-02 (stale snapshot after InsufficientVerbsError) and WR-01b (mid-quiz snapshot test that could not fail).

## Tasks

1. Commit 54f89e4: error branch of `startQuiz` now sets `verbs: []`, `learning/sentences: undefined`, `source: null`. The regression test was red first (failing assertion: `expect(state.sentences).toBeUndefined()`, received the stale `sentencesA` object). The vacuous re-point test was renamed "snapshots the sentences resolved at each startQuiz call" with the mid-quiz lines removed.
2. Second commit: `__tests__/useQuizStore-snapshot.test.ts` mocks only `remote.ts`, runs the real `refreshInBackground` mid-session, asserts the session snapshot is unchanged and the next `startQuiz` picks up remote sentences.

## Mutation proof

Removing `sentences,` from the `cachedResult` object in `refreshInBackground` made the new test fail (1 failed). Restored via `git checkout`; test green; `git diff --stat src/dataset/source.ts` is empty.

## Verification

`npm test` 27 suites / 344 tests pass; `npm run typecheck` and `npm run lint` clean.

## Deviations from Plan

None. Environment note: worktree HEAD was not at the expected base, so it was reset to 0b93579 per the startup check, and `node_modules` was symlinked (gitignored) from the main checkout.

## Self-Check: PASSED
