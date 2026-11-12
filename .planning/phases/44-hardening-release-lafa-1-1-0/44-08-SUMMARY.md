---
phase: 44-hardening-release-lafa-1-1-0
plan: 08
subsystem: release
tags: [app-store-connect, submission, lafa-1.1.0]
requires: [44-06, 44-07]
provides: [Lafa 1.1.0 (10) submitted for App Review, v1.1.0 submission log]
affects: [44-09]
key-files:
  modified: [store/submission-log.md, store/metadata/review-notes.md, store/metadata/description.md, store/screenshots/README.md, store/README.md, store/screenshots/01-setup.png, store/screenshots/02-quiz-locked.png, store/screenshots/03-results.png, store/screenshots/04-quiz-blank.png]
  created: [store/metadata/promotional-text.txt]
decisions:
  - "Screenshot contract changed to 1206x2622 (iPhone 17 Pro) for the ASC iOS 27 iPhone slot"
metrics:
  completed: 2026-11-12
---

# Phase 44 Plan 08: ASC entry and submission of Lafa 1.1.0 (10) Summary

Lafa 1.1.0 build 10 (EAS 70db8f09-6e6d-4d7c-b667-3fe8a65b5b2e) was submitted for App Review on ~2026-11-12T14:12Z ("Waiting for Review"), automatic release with 7-day phased release ON (confirmed after submit). Everything is recorded in the "# Lafa v1.1.0" section of store/submission-log.md.

Commits: 26fa56a (pre-entry log), plus the record/assets commit for Task 3.

## Deviations from Plan

1. [Rule 3 - Blocking] ASC rejected the 1320x2868 screenshots ("File dimensions are invalid"); the iPhone slot takes 1206x2622 / 1179x2556. All four recaptured on iPhone 17 Pro, uploaded 01-04. README contract updated.
2. New iOS 27 header/search-results creative assets left empty (optional).
3. Description entered as plain text (no markdown, unwrapped) with one added sentence about needing a connection; description.md updated.
4. Promotional text added (161 chars), tracked in store/metadata/promotional-text.txt.
5. Review notes shortened from 4310 to 3815 chars (ASC limit 4000).
6. TestFlight "What to Test" for build 10 filled.

Learnings for future submissions are in the log and store/screenshots/README.md.

## Status
REL-03 and REL-04 intentionally remain pending (review outcome, release and hand-off line 2 are 44-09). No stubs.

## Self-Check: PASSED
