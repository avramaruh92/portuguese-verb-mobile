---
phase: 44-hardening-release-lafa-1-1-0
plan: 11
subsystem: release
tags: [eas, testflight, gap-closure, REL-01, REL-02]
requires: [44-10]
provides:
  - EAS production build 10 (1.1.0) from the REL-02f fix, recorded as the final build
  - Build 10 submitted via eas submit --id and installed from TestFlight on iPhone 14 Pro
affects: [44-12]
key-files:
  modified:
    - .planning/phases/44-hardening-release-lafa-1-1-0/44-EVIDENCE.md
decisions:
  - "Build 9 superseded and never submitted for App Review; build 10 is the final submitted build (D-12)"
metrics:
  completed: 2026-11-10
  tasks: 3
requirements-completed: [REL-01, REL-02, REL-03]
---

# Phase 44 Plan 11: Build 10 Release (gap closure) Summary

EAS production build 10 of Lafa 1.1.0 (EAS 70db8f09-6e6d-4d7c-b667-3fe8a65b5b2e, commit d67a792, containing the 44-10 ScrollView fix) was built, submitted by exact id, processed in App Store Connect ("Ready to Submit"), and installed from TestFlight as "1.1.0 (10)" on an iPhone 14 Pro (iOS 27.0.1).

## Commits

- 802cfd7 docs(44-11): record EAS production build 10 (gap closure)
- 187c0c2 docs(44-11): record build 10 TestFlight install

## Task 2 (human-action)

Developer ran eas submit with --id, saw ASC "Ready to Submit" on 2026-11-10 ~23:03 UTC, installed on 2026-11-10, and the app opened on launch. Smoke test is plan 44-12.

## Deviations from Plan

None - plan executed as written.

## Self-Check: PASSED
