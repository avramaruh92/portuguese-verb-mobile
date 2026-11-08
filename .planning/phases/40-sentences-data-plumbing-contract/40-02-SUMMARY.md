---
phase: 40-sentences-data-plumbing-contract
plan: 02
subsystem: contract-testing
tags: [fixture, preflight, sentences, payload-budget]
requires: []
provides:
  - pinned v1.2 contract fixture
  - preflight semantic live-parity check
  - 40-CONTRACT-RECORD.md
affects: [40-04]
tech-stack:
  added: []
  patterns: [order-sensitive semantic parity, node-only preflight imports]
key-files:
  created:
    - __tests__/fixtures/content-verbs-v1.2.sample.json
    - .planning/phases/40-sentences-data-plumbing-contract/40-CONTRACT-RECORD.md
  modified:
    - scripts/preflight.ts
key-decisions:
  - "Parity is JSON.stringify equality of parsed bodies, never bytes"
requirements-completed: [SENT-04, SENT-05]
duration: 10min
completed: 2026-11-08
---

# Phase 40 Plan 02: Fixture pin, preflight parity, payload budget Summary

Backend v1.2 fixture pinned byte-for-byte (sha256 d7803364..., 444,831 B, backend 7a97fe1), with an order-sensitive live parity check in `npm run preflight` and a contract/budget record.

## Tasks

1. Fixture copy (459c21c): cmp, sha256, size, ancestry of 7a97fe1 all verified; v0.4 untouched.
2. Preflight `checkSentencesParity` (083f75e): typecheck and api-host-guard pass; no src/Expo imports.
3. Contract record (see git log, docs(40-02) commit): preflight 5/5 passed, parity PASS "50 sentence verbs / 1200 slots"; br size 39,195 B confirmed.

## Deviations from Plan

None - plan executed as written. Worktree base was corrected via `git reset --hard 567de3b` at start, as instructed.

## Issues

Node prints a module-type warning when running preflight (pre-existing style, ESM syntax in a CJS-typed package); harmless.

## Self-Check: PASSED
