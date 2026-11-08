---
phase: 40-sentences-data-plumbing-contract
plan: 03
subsystem: dataset-store
tags: [sentences, plumbing, zustand, remote-fetch]
requires: [40-01]
provides:
  - fetchRemoteVerbs returns { verbs, learning, sentences }
  - ResolvedVerbs.sentences at all three construction sites
  - useQuizStore.sentences snapshot (cleared on reset)
affects: [41]
key-files:
  modified:
    - src/dataset/remote.ts
    - src/dataset/source.ts
    - src/store/useQuizStore.ts
    - __tests__/dataset-remote.test.ts
    - __tests__/dataset-source.test.ts
    - __tests__/useQuizStore.test.ts
requirements-completed: [SENT-01, SENT-02, SENT-03]
completed: 2026-11-08
---

# Phase 40 Plan 03: Sentences Plumbing Summary

The parsed `sentences` block now flows from `fetchRemoteVerbs` through `ResolvedVerbs` (remote, local fallback, background refresh) into a refresh-immune `useQuizStore` snapshot.

## Commits
- 8c4106e: parseSentences in fetchRemoteVerbs (8 new tests)
- e17903f: sentences carried at all three ResolvedVerbs sites (+ typed store-test literals)
- third commit: store snapshot, reset clearing, superseded-call and mid-quiz re-point tests

## Notes
- Local fallback has `sentences: undefined`; no bundled sentences (D-11).
- refreshInBackground carries sentences (SENT-02 trap) and is tested.
- TIMEOUT_MS, fetch init (no headers), startToken guard and src/quiz/ untouched.

## Deviations from Plan
None. Worktree base was reset to d3eee2f at startup per the branch check.

## Verification
`npm test` (323 tests), `npm run typecheck`, `npm run lint` all clean.

## Known Stubs
None.

## Self-Check: PASSED
