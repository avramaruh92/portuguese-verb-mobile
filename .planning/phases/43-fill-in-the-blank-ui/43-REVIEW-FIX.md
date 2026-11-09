---
phase: 43-fill-in-the-blank-ui
fixed_at: 2026-11-09T00:00:00Z
review_path: .planning/phases/43-fill-in-the-blank-ui/43-REVIEW.md
iteration: 1
findings_in_scope: 2
fixed: 1
skipped: 1
status: partial
---

# Phase 43: Code Review Fix Report

**Fixed at:** 2026-11-09
**Source review:** .planning/phases/43-fill-in-the-blank-ui/43-REVIEW.md
**Iteration:** 1

**Summary:**
- Findings in scope: 2
- Fixed: 1
- Skipped: 1

## Fixed Issues

### WR-02: Blank-question feedback test does not exercise the real wiring

**Files modified:** `src/feedback/modalProps.ts` (new), `app/quiz.tsx`, `__tests__/feedback-payload.test.ts`
**Commit:** 4ade93c
**Applied fix:** Extracted the question to ReportFeedbackModal props mapping into a pure helper, `buildReportModalProps(question, lockedChoice)`. `app/quiz.tsx` now spreads it into the modal. New tests run a real `BlankQuestion` through the helper and then `buildFeedbackPayload`. They assert exactly five contract fields, no sentence text and no questionType, and the 8-key payload. npm test (508 passing), typecheck and lint are clean.

## Skipped Issues

### WR-01: Layout shift on answer for blank questions

**File:** `app/quiz.tsx:191-205`, `src/components/BlankSentenceCard.tsx:50-68`
**Reason:** No code change. The review's own fix is "verify on a small device, then adjust if it misbehaves", and this cannot be device-tested here. The scroll-offset concern also looks unfounded on reading the code. `handleRevealLayout` reads the verdict block's post-shift `y`, and `scrollY` and `viewportH` are not changed by the card growing. The choices do move down by one translation line on reveal. Reserving that height would mean mounting the translation before answering (hidden), which risks the answer leak that EXMP-06 and D-06/D-10 deliberately prevent. That is a design decision, not a safe mechanical fix.
**Needs follow-up:** HUMAN-UAT item 3 (device check on a small screen with a long sentence) is still required. If the shift is objectionable, reserve the height with an accessibility-hidden placeholder.
**Original issue:** The card swaps from a single-line blank to the filled sentence plus a new translation Text on answer, shifting the choices and possibly affecting the reveal scroll.

---

_Fixed: 2026-11-09_
_Fixer: Claude (gsd-code-fixer)_
_Iteration: 1_
