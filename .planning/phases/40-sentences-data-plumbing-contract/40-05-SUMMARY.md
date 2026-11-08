---
phase: 40-sentences-data-plumbing-contract
plan: 05
subsystem: sentences
tags: [gap-closure, prototype-pollution, contract-test, preflight]
requires: []
provides:
  - null-prototype parseSentences with own-property reads
  - getSentence own-property checks at verb, tense, subject
  - literal join-rule contract test
  - per-section preflight parity diff
affects: [src/sentences/schema.ts, src/sentences/lookup.ts, scripts/preflight.ts]
key-files:
  modified:
    - src/sentences/schema.ts
    - src/sentences/lookup.ts
    - __tests__/sentences-schema.test.ts
    - __tests__/sentences-lookup.test.ts
    - __tests__/contract-fixture-v1.2.test.ts
    - scripts/preflight.ts
requirements-completed: [SENT-01, SENT-04]
duration: ~15min
completed: 2026-11-08
---

# Phase 40 Plan 05: Sentences hardening (CR-01, WR-01a, WR-03, IN-01) Summary

parseSentences now builds Object.create(null) containers with own-property reads, so verb keys like toString can no longer write onto shared built-ins (T-40-01); the join-rule contract test pins literal fixture sentences.

## Tasks and commits

1. Task 1 (CR-01, IN-01): 9adbd42. Null-prototype containers at all three levels, `ownValue` helper for input maps, explicit hasOwnProperty checks replacing `??=`, NFD verb keys dropped, getSentence own-property checks at every level. Used `Object.prototype.hasOwnProperty.call` (no `Object.hasOwn`).
2. Task 2 (WR-01a, WR-03): see git log (`test(40-05)`). Contract test uses an `it.each` of three literal sentences plus a whole-word-absence check over all slots (count equals fixture leaf count). Preflight label is now "/content/verbs fixture parity" and reports differing sections, first differing verbs[] index/name, and inspect-first advice.

## Red run (before src change)

13 failed: 7 `keeps <key> as an own key without touching built-ins` (toString, hasOwnProperty, valueOf, isPrototypeOf, propertyIsEnumerable, toLocaleString, __defineGetter__), `builds null-prototype containers`, `reads input tense and subject maps by own property only`, `drops NFD verb keys and keeps NFC siblings (IN-01)`, and 3 getSentence tests (inherited subject key, inherited tense+subject, parsed block keyed toString). All green after the fix.

## Mutation proof

composeSentence changed to insert a space: 3 literal join-rule rows went red (3 failed, 19 passed). Restored via `git checkout`: 22/22 green. No diff left in src/sentences/lookup.ts beyond Task 1.

## Verification

npm test 358/358 passing (26 suites), typecheck clean, lint clean, no `console.` in src.

## Deviations from Plan

- Worktree base was wrong (merge-base 813c3e4); reset to the required 0b93579 at startup per the branch check.
- Symlinked main repo node_modules into the worktree to run tests (untracked, not committed).
- Task 1 tests and fix were committed together in one commit (red run was recorded before the src change, but not as a separate commit).

## Known Stubs

None.

## Self-Check: PASSED
