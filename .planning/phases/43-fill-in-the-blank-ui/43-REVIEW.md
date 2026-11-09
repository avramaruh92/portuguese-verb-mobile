---
phase: 43-fill-in-the-blank-ui
reviewed: 2026-11-09T00:00:00Z
depth: standard
files_reviewed: 6
files_reviewed_list:
  - app/quiz.tsx
  - src/components/BlankSentenceCard.tsx
  - src/components/ExamplePanel.tsx
  - src/quiz/blankLabels.ts
  - __tests__/quiz-blankLabels.test.ts
  - __tests__/feedback-payload.test.ts
findings:
  critical: 0
  warning: 2
  info: 3
  total: 5
status: issues_found
---

# Phase 43: Code Review Report

**Reviewed:** 2026-11-09
**Depth:** standard
**Files Reviewed:** 6
**Status:** issues_found

## Summary

The phase 43 diff is generally sound. The unanswered `BlankSentenceCard` builds its accessibility label from the slot only, so the correct form cannot leak to VoiceOver before the learner answers. I found no security issues and no crashes. The findings below are layout and accessibility robustness problems, plus one test that proves less than its name claims.

## Warnings

### WR-01: Layout shift on answer for blank questions

**File:** `app/quiz.tsx:191-205`, `src/components/BlankSentenceCard.tsx:50-68`
**Issue:** When the learner answers, the card swaps from a single-line blank to the filled sentence plus a new translation `Text`. The translation is mounted only after answering, so it adds height above the choices, and the choice the learner just tapped moves under their finger. The reveal-scroll logic (`handleRevealLayout`) measures only the verdict block's layout. It sees the post-shift `y`, but `computeRevealScrollY` depends on the `scrollY` and `viewportH` captured before the shift. On small screens or with long sentences the reveal can scroll to the wrong offset or hide the verdict.
**Fix:** Verify on a small device with a long sentence. If it misbehaves, reserve the translation's height, or trigger the reveal scroll from a layout callback on the card that fires after the swap. The reveal currently fires from the verdict block's `onLayout` only.

### WR-02: Blank-question feedback test does not exercise the real wiring

**File:** `__tests__/feedback-payload.test.ts:105-157`
**Issue:** The "blank-question feedback payload" tests build a `BlankQuestion` and then copy its fields by hand into `buildFeedbackPayload`. `buildFeedbackPayload` never receives the question, so the assertions `"questionType" in payload === false` and "no sentence text" hold trivially for any input. They would still pass if `app/quiz.tsx` started leaking `questionType` or the sentence into the `ReportFeedbackModal` payload. The test name claims to pin D-15/D-16 but does not guard the actual call site.
**Fix:** Test the code that maps a question to the modal props. Extract that mapping into a pure helper, or assert on what `ReportFeedbackModal` passes to `buildFeedbackPayload`, and run the blank question through it.

## Info

### IN-01: Screen reader reads the sentence twice after answering

**File:** `app/quiz.tsx:100-110`, `src/components/BlankSentenceCard.tsx:56-67`
**Issue:** `handleSelect` queues an announcement that already includes `Example: <sentence> <translation>` (`buildAnnouncement`). The answered card now exposes the same sentence and translation as two focusable accessible elements. For blank questions, VoiceOver users hear the content once in the announcement and again when they traverse the card.
**Fix:** For `fill_in_the_blank`, pass `sentence: undefined` to `buildAnnouncement`, so the announcement carries only the verdict. The card is the single source of sentence text. Alternatively, leave the duplication in place if it is intentional.

### IN-02: `buildBlankLabel` only handles commas and a fixed set of punctuation

**File:** `src/quiz/blankLabels.ts:14-24`
**Issue:** Only trailing commas on `before` are stripped. A `before` of `"Ele disse: "` gives `"Ele disse:, blank"`. An `after` that starts with a quote, dash, or closing parenthesis, such as `") disse"`, gets a `", "` prefix that reads oddly. The current fixtures avoid these cases, so this is a latent issue only.
**Fix:** Extend the trailing-strip regex to `/[,;:]+$/`. Treat closing punctuation such as `)` and `"` the same way as the `.!?;:…` set.

### IN-03: Repeated 150-character comment on every `accessibilityLanguage` prop

**File:** `src/components/BlankSentenceCard.tsx:27,56,62`, `src/components/ExamplePanel.tsx:20,28`
**Issue:** The identical D-14 / A11Y-05 comment appears five times. This is a maintenance burden and adds visual noise.
**Fix:** Keep the comment once per file, or state the rationale once in a shared constants module such as `LANG_PT = "pt-PT"` and `LANG_EN = "en"`.

---

_Reviewed: 2026-11-09_
_Reviewer: Claude (gsd-code-reviewer)_
_Depth: standard_
