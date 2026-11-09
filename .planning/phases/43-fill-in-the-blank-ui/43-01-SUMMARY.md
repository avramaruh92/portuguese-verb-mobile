---
phase: 43-fill-in-the-blank-ui
plan: 01
subsystem: ui
tags: [typescript, jest, voiceover, accessibility, feedback-contract, blank-labels]

# Dependency graph
requires:
  - phase: 40-sentences-data-plumbing-contract
    provides: SentenceSlot type (src/sentences/types.ts)
  - phase: 41-question-engine-mix
    provides: BlankQuestion union with sentence (src/quiz/types.ts)
  - phase: 42-example-panel-shared-feedback-layout
    provides: tenseLabels / tenseGrammarNames / subjectLabels, buildFeedbackPayload contract
provides:
  - BLANK_RUN, buildBlankLabel, buildHintLine pure helpers (src/quiz/blankLabels.ts)
  - 8-key POST /feedback regression pin for blank questions
affects: [43-fill-in-the-blank-ui Plans 02-03 (BlankSentenceCard rendering), src/components/BlankSentenceCard]

# Tech tracking
tech-stack:
  added: []
  patterns:
    - pure framework-free label helper + plain Jest exact-string tests (announce.ts precedent)
    - exact Object.keys().sort() key-set contract test

key-files:
  created:
    - src/quiz/blankLabels.ts
    - __tests__/quiz-blankLabels.test.ts
  modified:
    - __tests__/feedback-payload.test.ts

key-decisions: []

patterns-established:
  - "buildBlankLabel takes only SentenceSlot (no form), so the correct answer cannot leak into the VoiceOver label by construction (D-10/A11Y-01)"
  - "Exact key-set equality via Object.keys().sort() instead of toMatchObject/toHaveProperty to pin the POST /feedback 8-key contract (BLANK-03)"

requirements-completed: [BLANK-01, BLANK-03, A11Y-01]

# Metrics
duration: 12min
completed: 2026-11-09
---

# Phase 43 Plan 01: Fill-in-the-Blank UI — Label Helpers Summary

**Pure, unit-tested blank-label helpers (`BLANK_RUN`, `buildBlankLabel`, `buildHintLine`) plus an exact 8-key `POST /feedback` regression pin for fill-in-the-blank questions**

## Performance

- **Duration:** 12 min
- **Started:** 2026-11-09T01:13:00Z
- **Completed:** 2026-11-09T01:25:09Z
- **Tasks:** 2
- **Files modified:** 3

## Accomplishments

- `BLANK_RUN` constant (exactly 6 underscores) so the blank width never leaks the answer length (D-06/D-07)
- `buildBlankLabel` produces the VoiceOver label ("Eu, blank, português.") from `before`/`after` only — no form argument, so the answer cannot leak by construction (D-10/A11Y-01)
- `buildHintLine` reuses `tenseLabels`/`tenseGrammarNames`/`subjectLabels` to build the meta-row-style hint, including grammar names for past tenses and omitting empty translations (D-08/BLANK-01)
- New exact key-set test pins a blank-question feedback payload to exactly 8 keys with no `questionType` and no sentence text (BLANK-03/D-15/D-16); `src/feedback/` is byte-untouched

## Task Commits

Each task was committed atomically (TDD RED → GREEN for Task 1; regression pin for Task 2):

1. **Task 1: Pure blank label helpers with unit tests** - `dd1e8d2` (test) + `5f5458c` (feat)
2. **Task 2: BLANK-03 exact key-set test for a blank-question payload** - `3c7b5f0` (test)

**Plan metadata:** captured in the final `docs(43-01)` commit alongside SUMMARY/STATE/ROADMAP/REQUIREMENTS.

## Files Created/Modified

- `src/quiz/blankLabels.ts` - framework-free `BLANK_RUN`, `buildBlankLabel`, `buildHintLine`
- `__tests__/quiz-blankLabels.test.ts` - 14 unit tests (BLANK-01, A11Y-01)
- `__tests__/feedback-payload.test.ts` - added `describe("blank-question feedback payload (BLANK-03 / D-15 / D-16)")` block (8 new tests)

## Decisions Made

None - followed the plan exactly. All design decisions (D-06, D-07, D-08, D-10, D-15, D-16) were pre-locked in `43-CONTEXT.md` and honoured verbatim. The `buildBlankLabel` trimming/joining algorithm follows the plan's specification (strip trailing/leading commas, join with ", ", append sentence-ending punctuation directly).

## Deviations from Plan

None - plan executed exactly as written.

## Issues Encountered

None. The negative-control check required by Task 2's acceptance criteria was run locally (temporarily injected `questionType: "x"` into `buildFeedbackPayload`, confirmed the 4 key-set tests fail, then reverted) — `git diff --quiet -- src/feedback/` still exits 0 afterward.

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness

- Plan 02 can render `BlankSentenceCard` against `buildBlankLabel`/`buildHintLine`/`BLANK_RUN` with a stable, tested contract.
- `src/feedback/`, `src/quiz/labels.ts`, and `app/quiz.tsx` were confirmed untouched, satisfying the plan's acceptance criteria.
- No blockers.

---
*Phase: 43-fill-in-the-blank-ui*
*Completed: 2026-11-09*
