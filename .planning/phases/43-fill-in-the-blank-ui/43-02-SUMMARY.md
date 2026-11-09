---
phase: 43-fill-in-the-blank-ui
plan: 02
subsystem: ui
tags: [typescript, react-native, expo, voiceover, accessibility, accessibilityLanguage, fill-in-the-blank]

# Dependency graph
requires:
  - phase: 43-fill-in-the-blank-ui
    provides: BLANK_RUN, buildBlankLabel, buildHintLine from Plan 01 (src/quiz/blankLabels.ts)
  - phase: 41-question-engine-mix
    provides: Question union with fill_in_the_blank discriminant (src/quiz/types.ts)
  - phase: 42-example-panel-shared-feedback-layout
    provides: sentenceParts, ExamplePanel, FeedbackVerdict, measured reveal block
provides:
  - BlankSentenceCard component (src/components/BlankSentenceCard.tsx)
  - pt-PT/en accessibilityLanguage tags on ExamplePanel sentence and translation
  - Quiz screen fill-in-the-blank question block branch with no duplicate ExamplePanel (app/quiz.tsx)
affects: [43-fill-in-the-blank-ui Plan 03 (real-device VoiceOver verification, D-14 outcome), src/components/BlankSentenceCard]

# Tech tracking
tech-stack:
  added: []
  patterns:
    - accessibilityLanguage on outer View/Text only, never a nested Text (RESEARCH Pitfall 1)
    - D-14 comment above every accessibilityLanguage use

key-files:
  created:
    - src/components/BlankSentenceCard.tsx
  modified:
    - src/components/ExamplePanel.tsx
    - app/quiz.tsx

key-decisions: []

patterns-established:
  - "Unanswered card is one accessible element (accessible + accessibilityRole text + buildBlankLabel) so the form and translation cannot leak to VoiceOver before answering (D-10/A11Y-01)"
  - "accessibilityLanguage sits on the outer View/Text only, never a nested Text (RESEARCH Pitfall 1); every use carries a D-14 comment noting the real-device check"

requirements-completed: [BLANK-02]

# Metrics
duration: 4min
completed: 2026-11-09
---

# Phase 43 Plan 02: Fill-in-the-Blank UI — Sentence Card & Question Block Summary

**`BlankSentenceCard` (blank vs completed sentence plus translation, with VoiceOver labels and pt-PT/en tags) and the Quiz screen fill-in-the-blank question block, with the standard `ExamplePanel` language-tagged**

## Performance

- **Duration:** 4 min
- **Started:** 2026-11-09T01:29:21Z
- **Completed:** 2026-11-09T01:32:55Z
- **Tasks:** 2
- **Files modified:** 3

## Accomplishments

- `BlankSentenceCard` renders the unanswered state as one accessible pt-PT element labelled by `buildBlankLabel(sentence)` (never the form, never the translation), showing a single wrapping 6-underscore `BLANK_RUN` blank
- After answering, the card renders the completed sentence in place — `parts.before` + correct form in bold + underline + `parts.after` — as an accessible pt-PT element labelled by `composeSentence(sentence, form)`, plus a separate accessible en-tagged translation element
- `ExamplePanel` (standard questions) now tags its sentence `pt-PT` and its translation `en` with a D-14 comment each; no visual or structural change
- `app/quiz.tsx` branches the question block: blank questions render "Complete the sentence", the `BlankSentenceCard`, and the `buildHintLine` hint line; the reveal block omits `ExamplePanel` on blank questions so the sentence appears once; standard questions render byte-identical to before

## Task Commits

Each task was committed atomically:

1. **Task 1: BlankSentenceCard component and ExamplePanel language tags** - `6148e0b` (feat)
2. **Task 2: Branch the Quiz question block and omit ExamplePanel on blank questions** - `bcdb1b5` (feat)

**Plan metadata:** captured in the final `docs(43-02)` commit alongside SUMMARY/STATE/ROADMAP/REQUIREMENTS.

## Files Created/Modified

- `src/components/BlankSentenceCard.tsx` - named-export card with unanswered/answered branches, tokens-only styles, D-10/D-11 accessibility split
- `src/components/ExamplePanel.tsx` - `accessibilityLanguage="pt-PT"` on the sentence Text, `"en"` on the translation Text, each with a D-14 comment
- `app/quiz.tsx` - `questionType` branch in the question block, `buildHintLine` hint line, `hintLine` style, and ExamplePanel gated off for blank questions in the reveal block

## Decisions Made

- The card carries no `marginTop` (the heading's `marginBottom: spacing.sm` supplies the 8px heading-to-card gap, matching the UI-SPEC vertical rhythm); this follows the plan's Task 1 action, which resolves the UI-SPEC's ambiguous "marginTop: spacing.sm" wording in favour of the heading-provided gap.
- All design decisions (D-01..D-16) were pre-locked in `43-CONTEXT.md`/`43-UI-SPEC.md` and honoured verbatim.

## Deviations from Plan

None - plan executed exactly as written. All acceptance grep gates for both tasks passed before each commit.

## Issues Encountered

None. `npm run typecheck`, `npm run lint`, and `npx jest` (506 tests, 33 suites) all green on both tasks; the `Text`/`View` `accessibilityLanguage` prop type-checks against React Native 0.86.2 (RESEARCH A1 confirmed).

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness

- Plan 03 (real-device verification) can verify the D-10/D-11 VoiceOver split and the pt-PT/en tags; `BlankSentenceCard` and the question block are stable and covered by the D-14 comments that record the device-check limitation.
- A11Y-05's code side (tags) is delivered here; the real-device VoiceOver verification and D-14 outcome recording remain for Plan 03, so A11Y-05 stays pending.
- No blockers.

---
*Phase: 43-fill-in-the-blank-ui*
*Completed: 2026-11-09*
