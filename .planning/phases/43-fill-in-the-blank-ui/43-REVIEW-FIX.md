---
phase: 43-fill-in-the-blank-ui
fixed_at: 2026-11-09T00:00:00Z
review_path: .planning/phases/43-fill-in-the-blank-ui/43-REVIEW.md
iteration: 2
findings_in_scope: 5
fixed: 3
skipped: 2
status: partial
---

# Phase 43: Code Review Fix Report

**Fixed at:** 2026-11-09
**Source review:** .planning/phases/43-fill-in-the-blank-ui/43-REVIEW.md
**Iteration:** 2

**Summary:**
- Findings in scope: 5
- Fixed: 3 (WR-02 from iteration 1, IN-02, IN-03)
- Skipped: 2 (WR-01 design decision from iteration 1, IN-01 locked decision D-13)

## Fixed Issues

### WR-02: Blank-question feedback test does not exercise the real wiring

**Files modified:** `src/feedback/modalProps.ts` (new), `app/quiz.tsx`, `__tests__/feedback-payload.test.ts`
**Commit:** 4ade93c
**Applied fix:** (iteration 1) Extracted the question to ReportFeedbackModal props mapping into a pure helper, `buildReportModalProps`, and tested a real `BlankQuestion` through it and `buildFeedbackPayload`.

### IN-02: buildBlankLabel only handles commas and a fixed set of punctuation

**Files modified:** `src/quiz/blankLabels.ts`, `__tests__/quiz-blankLabels.test.ts`
**Commit:** daa83c5
**Applied fix:** The trailing strip on `before` is now `/[,;:]+$/`, so "Ele disse: " gives "Ele disse, blank, ontem.". Closing punctuation (`)`, `"`, `”`, `»`) on `after` is appended directly. Two unit tests added. npm test (510 passing), typecheck and lint clean.

### IN-03: Repeated comment on every accessibilityLanguage prop

**Files modified:** `src/components/BlankSentenceCard.tsx`, `src/components/ExamplePanel.tsx`
**Commit:** 7c8755f
**Applied fix:** One full D-14 / A11Y-05 comment kept at the first use in `BlankSentenceCard.tsx`. `ExamplePanel.tsx` has one full comment that points to it. The other uses are short references. All `accessibilityLanguage=` props are kept (BlankSentenceCard 3, ExamplePanel 2). Tests, typecheck and lint clean.

## Skipped Issues

### WR-01: Layout shift on answer for blank questions

**File:** `app/quiz.tsx:191-205`, `src/components/BlankSentenceCard.tsx:50-68`
**Reason:** Design decision, carried forward from iteration 1. Reserving the translation height would mean mounting it before answering, which risks the answer leak that EXMP-06 and D-06/D-10 prevent. The scroll-offset concern looks unfounded on reading the code. HUMAN-UAT item 3 (small-device check) is still required.
**Original issue:** The card swaps from a single-line blank to the filled sentence plus a translation on answer, shifting the choices.

### IN-01: Screen reader reads the sentence twice after answering

**File:** `app/quiz.tsx:100-110`, `src/components/BlankSentenceCard.tsx:56-67`
**Reason:** Locked decision D-13 requires the post-answer announcement to be `buildAnnouncement` unchanged on blank questions, including the "Example: ..." wording, with no blank-specific branch. The reviewer's fix (drop the sentence for blank questions) is exactly that branch. D-11 also requires the card to expose the sentence and translation as separate elements. The duplication is a known consequence of those decisions. It could be revisited by amending D-13 after the device VoiceOver check.
**Original issue:** VoiceOver users hear the sentence in the announcement and again when traversing the card.

---

_Fixed: 2026-11-09_
_Fixer: Claude (gsd-code-fixer)_
_Iteration: 2_
