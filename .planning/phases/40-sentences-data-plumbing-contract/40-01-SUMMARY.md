---
phase: 40-sentences-data-plumbing-contract
plan: 01
subsystem: sentences
tags: [zod, parser, sentences, tolerant-parse]
requires: []
provides:
  - parseSentences, SentenceSlotSchema (src/sentences/schema.ts)
  - Sentences, SentenceSlot types (src/sentences/types.ts)
  - getSentence, composeSentence (src/sentences/lookup.ts)
affects: [40-03, 40-04]
tech-stack:
  added: []
  patterns: [per-slot tolerant parse, own-property lookup]
key-files:
  created:
    - src/sentences/types.ts
    - src/sentences/schema.ts
    - src/sentences/lookup.ts
    - __tests__/sentences-schema.test.ts
    - __tests__/sentences-lookup.test.ts
key-decisions:
  - "NFC check fails open per slot (A1); empty before/after allowed (A2); extra leaf fields stripped (A5)"
requirements-completed: [SENT-01]
duration: 10min
completed: 2026-11-08
---

# Phase 40 Plan 01: Sentences Domain Summary

Never-throwing per-slot tolerant `parseSentences` plus name-keyed `getSentence`/`composeSentence` helpers, with 31 passing unit tests.

## Commits
- 029da58: types, schema, schema tests
- (second commit): lookup and lookup tests

## Deviations from Plan
None. The worktree base was reset to 567de3b at startup per the branch check.

## Verification
jest (31 tests), `npm run typecheck`, `npm run lint` all clean.

## Known Stubs
None.

## Self-Check: PASSED
