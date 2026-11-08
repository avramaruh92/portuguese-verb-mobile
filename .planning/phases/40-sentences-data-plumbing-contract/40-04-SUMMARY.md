---
phase: 40-sentences-data-plumbing-contract
plan: 04
subsystem: testing
tags: [jest, contract-test, sentences, fixture]
requires: ["40-01", "40-02", "40-03"]
provides:
  - v1.2 contract test (hash pin, join rule, sparse clones, v0.4 regression)
affects: []
tech-stack:
  added: []
  patterns: [sha256-pinned fixture, in-test deep-clone mutation]
key-files:
  created:
    - __tests__/contract-fixture-v1.2.test.ts
  modified: []
key-decisions:
  - "Tasks 1 and 2 touch one file and were committed together in a single commit"
requirements-completed: [SENT-04, SENT-01]
duration: 10min
completed: 2026-11-08
---

# Phase 40 Plan 04: v1.2 Contract Test Summary

Data-driven v1.2 contract test that pins the backend fixture by sha256 and byte length, proves the full fetch path and the join rule by verb name, and covers 10 sparse and malformed cases from in-test clones.

## Accomplishments
- Provenance comment (backend 7a97fe1, sha256, 444,831 bytes) plus Jest assertions that fail CI on drift.
- Fixture passes validateDataset, LearningContentSchema, parseSentences and fetchRemoteVerbs. Leaf counts come from an independent walk, with no hard-coded total.
- Join rule checked for falar and pôr, then for every parsed slot against the fixture's own verbs.
- Clone cases: missing slot, tense or verb; sentences key removed; version 2; non-object sentences; corrupt leaves; NFD leaf; extra field and unknown tense; all leaves empty. Verbs and learning stay whole in every case.
- Frozen v0.4 fixture yields sentences undefined. contract-fixture.test.ts is untouched.

## Verification
19 tests pass in the new file. Full suite: 26 suites, 342 tests pass. typecheck and lint are clean.

## Deviations from Plan
- The worktree started at 813c3e4 (behind the expected base). It was reset to 23e60da per the branch check. Otherwise the plan was executed as written.
- Tasks 1 and 2 are one commit (70f137e) because they share one file.

## Commits
- 70f137e: test(40-04): add v1.2 contract fixture test

## Self-Check: PASSED
