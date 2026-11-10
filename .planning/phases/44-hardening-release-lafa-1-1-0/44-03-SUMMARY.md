---
phase: 44-hardening-release-lafa-1-1-0
plan: 03
subsystem: release
tags: [eas, testflight, release, evidence]
requires: [44-01, 44-02]
provides:
  - EAS production build 1.1.0 (9) recorded (REL-01)
  - TestFlight install of build 9 recorded (REL-02 install)
affects: [44-04, 44-05, 44-08]
key-files:
  modified:
    - .planning/phases/44-hardening-release-lafa-1-1-0/44-EVIDENCE.md
decisions:
  - Build 9 (EAS id 89421600-c208-4dc1-ae12-c99f387d13d3) is the candidate for REL-02 checks and App Store submission
metrics:
  completed: 2026-11-10
  tasks: 3
  files: 1
---

# Phase 44 Plan 03: EAS build and TestFlight install Summary

EAS production build Lafa 1.1.0 (9) was built from gate-verified commit aeea6ef, submitted with `eas submit --id`, and installed from TestFlight on an iPhone 14 Pro, with evidence recorded in 44-EVIDENCE.md.

## Tasks

| Task | Name | Commit |
|------|------|--------|
| 1 | EAS production build 1.1.0 (9), REL-01 recorded | 3e23acf |
| 2 | Developer submit + TestFlight install (human-action) | resolved by developer, no commit |
| 3 | REL-02 TestFlight install recorded | 8cd4de4 |

## Outcomes

- ASC status for build 9: "Ready to Submit", observed 2026-11-10 ~21:40 WET (21:40 UTC).
- TestFlight showed "1.1.0 (9)", matching REL-01.
- Installed 2026-11-09 (night) on iPhone 14 Pro; additionally installed 2026-11-10 by a second internal tester on an iPhone 13 Pro.
- No Apple ID, email or UDID recorded.

## Deviations from Plan

1. Exact iOS version not reported by the developer; recorded as "latest public iOS (exact version not reported)" instead of the plan's expected iOS 27.0.1.
2. An extra internal tester install on iPhone 13 Pro (2026-11-10, same build) was added as a line in the REL-02 section. The Device matrix is still pending (plan 44-05), so no matrix row was added; its planned rows are unchanged.

## Known Stubs

None.

## Self-Check: PASSED

44-EVIDENCE.md REL-02 section verified by the plan's automated check; commits 3e23acf and 8cd4de4 exist.
