---
phase: 42-example-panel-shared-feedback-layout
fixed_at: 2026-11-08T00:00:00Z
review_path: .planning/phases/42-example-panel-shared-feedback-layout/42-REVIEW.md
iteration: 1
findings_in_scope: 10
fixed: 9
skipped: 1
status: partial
---

# Phase 42: Code Review Fix Report

**Fixed at:** 2026-11-08
**Source review:** .planning/phases/42-example-panel-shared-feedback-layout/42-REVIEW.md
**Iteration:** 1

**Summary:**
- Findings in scope: 10 (scope `all`: 3 Warning + 7 Info)
- Fixed: 9 (WR-01, WR-02, WR-03 and IN-05 in an earlier pass; IN-01, IN-02, IN-03, IN-04, IN-07 in this pass)
- Skipped: 1 (IN-06, deferred)

## Fixed Issues

### WR-01: Translation text in the Example panel fails WCAG AA contrast (4.16:1)

**Files modified:** `src/components/ExamplePanel.tsx`
**Commit:** 136ca2e
**Applied fix:** The translation style now uses `colors.text` instead of `colors.textSecondary`. It stays separated from the sentence by the existing `marginTop: spacing.sm`. No token values changed, so `src/theme/tokens.test.ts` did not need an update. (Checked again in this pass: still in place.)

### WR-02: Reveal scroll ignores the ExplanationPanel, so wrong-answer teaching can stay below the footer

**Files modified:** `app/quiz.tsx`
**Commit:** 3a603f9
**Status:** fixed: requires human verification (scroll and layout behaviour, check on a device)
**Applied fix:** Moved `{explanation && <ExplanationPanel />}` inside the `onLayout={handleRevealLayout}` wrapper, after `ExamplePanel`. `explanation` is only defined when `lockedChoice !== null`, so nothing else changes. The `feedbackRowAfterExplanation` spacing on the row below still applies. (Checked again in this pass: still in place.)

### WR-03: The hidden "Report a problem" button can still be reached with VoiceOver before answering

**Files modified:** `app/quiz.tsx`
**Commit:** f44725e
**Applied fix:** Replaced the deprecated `pointerEvents` prop with `disabled={lockedChoice === null}`. Added `accessibilityElementsHidden` and `importantForAccessibility="no-hide-descendants"` while the button is gated, plus `accessibilityRole="button"` and `accessibilityLabel="Report a problem"`. The opacity-0 style is kept so the layout does not shift. (Checked again in this pass: still in place.)

### IN-05: Using `pointerEvents` as a Pressable prop is deprecated in favor of the style property

**Files modified:** `app/quiz.tsx`
**Commit:** f44725e (same commit as WR-03)
**Applied fix:** The WR-03 fix removed the `pointerEvents` prop and replaced it with `disabled`. No separate change was needed.

### IN-01: "Incorrect" heading contrast is borderline (4.20:1)

**Files modified:** `src/components/FeedbackVerdict.tsx`
**Commit:** aee0118
**Applied fix:** The verdict heading style spreads `typography.heading` and then sets `fontWeight: "700"`, with a comment explaining the WCAG large-text reason. No typography preset has weight 700, so this is a small local override. No token values changed. The design owner should still confirm that bold 20px is the intended treatment.

### IN-02: Verdict heading has no header role

**Files modified:** `src/components/FeedbackVerdict.tsx`
**Commit:** 8338360
**Applied fix:** Added `accessibilityRole="header"` to the "Correct!" / "Incorrect" `Text`.

### IN-03: `sentenceParts` is an identity wrapper that duplicates `composeSentence`'s join contract

**Files modified:** `src/sentences/lookup.ts`, `src/quiz/sentenceParts.ts`
**Commit:** b04e557
**Applied fix:** `composeSentence` now builds its result from `sentenceParts(slot, conjugated)` and joins the parts. The before + form + after split now lives in one place, shared by the spoken string (`announce.ts`) and the visual `ExamplePanel`. A comment in `sentenceParts.ts` says to keep that file free of value imports from `src/sentences/`. Today it imports only types from there, so there is no runtime import cycle. Output is the same: the lookup, announce, sentenceParts and contract-fixture-v1.2 suites pass.

### IN-04: The fixture-wide announcement test re-implements the code it tests and uses `any`

**Files modified:** `__tests__/quiz-announce.test.ts`
**Commit:** 697d4a5
**Applied fix:** Replaced `Object.entries<any>` with small `FixtureSlot` / `FixtureVerb` interfaces and type guards. The fixture is parsed as `unknown` and narrowed, with no casts. The test no longer rebuilds the expected string. It checks invariants instead:
- the exact head prefix
- exactly one space before the translation
- no double spaces anywhere
- the form sits exactly between the raw `before` and `after`

The "form appears exactly once" check the review suggested is not used, because the form also appears as a substring elsewhere in 2 of the fixture sentences. The hard-coded `count === 1200` is now `count > 0`, and the test also checks that every fixture verb entry passes the guard.

### IN-07: JSX indentation does not match the new wrapper

**Files modified:** `app/quiz.tsx`
**Commit:** 61c6318
**Applied fix:** Moved the `ScrollView` and footer block (old lines 166-306) one level deeper, under `<View style={styles.container}>`. Only whitespace changed: `git diff -w` is empty.

## Skipped Issues

### IN-06: Blank questions already produced by the engine render as standard questions on this screen

**File:** `app/quiz.tsx:188-229`
**Reason:** Deferred to Phase 43 / release gating. Phase 43 adds the fill-in-the-blank UI. No feature flag was added and engine behavior was not changed, as instructed. Do not cut a release build between Phase 42 and Phase 43.
**Original issue:** `generate()` (Phase 41) already emits `questionType: "fill_in_the_blank"` questions whenever remote sentences resolve. The quiz screen never branches on `questionType`, so those questions render as plain conjugation prompts until Phase 43 lands.

## Verification

Run after all fixes, on `main` at 61c6318:
- `npm run typecheck`: clean
- `npm run lint`: clean (no warnings, no new suppressions)
- `npm test`: 32 suites, 484 tests passed

---

_Fixed: 2026-11-08_
_Fixer: Claude (gsd-code-fixer)_
_Iteration: 1_
