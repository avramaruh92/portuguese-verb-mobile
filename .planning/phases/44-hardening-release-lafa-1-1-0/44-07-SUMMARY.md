---
phase: 44-hardening-release-lafa-1-1-0
plan: 07
subsystem: release-assets
tags: [REL-03, screenshots, app-store]
requires: [44-12]
provides:
  - Retaken 02-quiz-locked.png (answered standard question with example panel)
  - New 04-quiz-blank.png (unanswered fill-in-the-blank question)
  - store/screenshots/README.md describing four shots with a v1.1.0 capture record
affects: [44-08, 44-09]
key-files:
  modified:
    - store/screenshots/02-quiz-locked.png
    - store/screenshots/README.md
  created:
    - store/screenshots/04-quiz-blank.png
metrics:
  completed: 2026-11-12
---

# Phase 44 Plan 07: 1.1.0 Store Screenshots Summary

Retook 02 with the example panel and added 04 as an unanswered blank question, both plain simctl captures from the Release build of Lafa 1.1.0 build 10 on iPhone 17 Pro Max, 1320x2868 with alpha removed; README now defines four shots.

## Tasks

| Task | Result | Commit |
|------|--------|--------|
| 1 Release build on iPhone 17 Pro Max | validate-brand 40/40; no app diff since d67a792; prebuild --clean, Release build installed; one booted device; no tracked files changed | none (nothing tracked) |
| 2 Capture (human-action) | Developer drove the simulator and signalled each state; orchestrator ran `xcrun simctl io booted screenshot` on 2026-11-12 with status bar override re-applied | files committed in Task 3 |
| 3 Verify and README | Both captures had alpha; removed with sharp removeAlpha() only; all four PNGs 1320x2868 hasAlpha no; 01/03 byte-identical to 63152b5; README updated | 8b79856 |

## States captured (described by the orchestrator from viewing the images, not developer-written)

- 02: standard multiple choice, trabalhar, Present, ele/ela, answered correctly ("trabalha"), Correct! verdict, Example panel ("A professora trabalha na escola de momento." / "These days, the teacher works at the school."), no Using saved content pill.
- 04: unanswered fill-in-the-blank, ver, Present, eles/elas, heading "Complete the sentence", sentence "Os meus amigos ______ filmes no cinema de momento.", hint line shown, Next disabled, no pill.

## Deviations from Plan

None to the plan's intent. The simctl captures carried an alpha channel (the plan anticipated this), so the permitted removeAlpha() remediation was applied. Status bar override had reset and was re-applied before capture; it was cleared afterwards.

## Notes

REL-03 intentionally left pending in REQUIREMENTS.md (submission in 44-08/44-09). REL-04 untouched.

## Self-Check: PASSED
