---
phase: 42-example-panel-shared-feedback-layout
reviewed: 2026-11-08T00:00:00Z
depth: standard
files_reviewed: 9
files_reviewed_list:
  - __tests__/quiz-announce.test.ts
  - __tests__/quiz-revealScroll.test.ts
  - __tests__/quiz-sentenceParts.test.ts
  - app/quiz.tsx
  - src/components/ExamplePanel.tsx
  - src/components/FeedbackVerdict.tsx
  - src/quiz/announce.ts
  - src/quiz/revealScroll.ts
  - src/quiz/sentenceParts.ts
findings:
  critical: 0
  warning: 3
  info: 7
  total: 10
status: issues_found
---

# Phase 42: Code Review Report

**Reviewed:** 2026-11-08
**Depth:** standard
**Files Reviewed:** 9
**Status:** issues_found

## Narrative Findings (AI reviewer)

## Summary

I reviewed the Phase 42 diff (`f6c0d15..HEAD`): the pinned Next footer, the verdict and example panel, choice accessibility, the VoiceOver announcement, and the reveal-scroll helper.

The pure helpers are correct. I checked `computeRevealScrollY` against how the quiz screen calls it. `layout.y` from the reveal `View` and `contentOffset.y` both use the ScrollView content container's coordinates. Because the block always sits inside the content, the target can never go past the maximum scroll offset, so the "max-clamp left to native" comment holds. The double-tap guard in `handleSelect` matches the store's own guard. Ref reads and writes happen only in effects and event handlers, which satisfies the React Compiler rule.

There are no blockers. The defects found are in accessibility (one text contrast failure and an invisible control that VoiceOver can still reach) and in the reveal scroll, which leaves the wrong-answer `ExplanationPanel` out of its scope.

## Warnings

### WR-01: Translation text in the Example panel fails WCAG AA contrast (4.16:1)

**File:** `src/components/ExamplePanel.tsx:52-56`
**Issue:** The translation is 16px regular text in `colors.textSecondary` (`#746D69`) on `colors.infoSoft` (`#DCEBF0`). The computed contrast ratio is 4.16:1, below the 4.5:1 AA minimum for normal-size text. The UI-SPEC's contrast note (42-UI-SPEC.md:90) found the same problem for `info` on `infoSoft` and moved the caption to `colors.text`, but it did not check the translation pairing. `textSecondary` passes only on the light `background`, not on the tinted card.
**Fix:** Use `colors.text` for the translation and separate it from the sentence by spacing alone, or add a darker secondary token (for example around `#5F5955`, which gives about 5.6:1 on `infoSoft`) and update `src/theme/tokens.test.ts` deliberately:
```ts
translation: {
  ...typography.body,
  color: colors.text,
  marginTop: spacing.sm,
},
```

### WR-02: Reveal scroll ignores the ExplanationPanel, so wrong-answer teaching can stay below the footer

**File:** `app/quiz.tsx:231-241`
**Issue:** `onLayout={handleRevealLayout}` is attached only to the verdict and example wrapper. `ExplanationPanel` renders after that wrapper (line 241). On a wrong answer with a sentence, which is the main teaching case, the scroll stops at the bottom of the example panel (`target = blockBottom - viewportH`). The explanation then stays hidden behind the pinned footer, with no cue that more content exists. EXMP-03 makes the explanation part of the wrong-answer feedback sequence (verdict, then example, then explanation). Because the screen now pins Next, a learner is more likely to tap Next without scrolling and never see the explanation.
**Fix:** Move `{explanation && <ExplanationPanel .../>}` inside the measured wrapper. The existing `blockH > viewportH` branch then keeps the verdict at the top when everything does not fit, which matches D-15 ("as much as fits"):
```tsx
{lockedChoice !== null && (
  <View onLayout={handleRevealLayout}>
    <FeedbackVerdict ... />
    <ExamplePanel ... />
    {explanation && <ExplanationPanel text={explanation} />}
  </View>
)}
```

### WR-03: The hidden "Report a problem" button can still be reached with VoiceOver before answering

**File:** `app/quiz.tsx:246-252`
**Issue:** Before answering, the button is hidden only with `opacity: 0` and `pointerEvents="none"`. Neither of these removes it from the accessibility tree. VoiceOver users swiping through the screen land on an invisible "Report a problem" control, which is the same opacity trick D-01 removed from Next in this phase. If it is activated, the modal opens with `selectedAnswer={lockedChoice ?? ""}`, an empty answer the feedback contract was not designed to accept. This phase adds role, label and state to the choices, so this gap is now the inconsistent part of the screen.
**Fix:** Hide it from assistive technology while it is gated, or do not render it at all, keeping a same-size spacer so the layout does not shift:
```tsx
<Pressable
  onPress={() => setReportVisible(true)}
  disabled={lockedChoice === null}
  accessibilityElementsHidden={lockedChoice === null}
  importantForAccessibility={lockedChoice === null ? "no-hide-descendants" : "auto"}
  accessibilityRole="button"
  style={[styles.reportButton, lockedChoice === null && styles.reportButtonHidden]}
>
```

## Info

### IN-01: "Incorrect" heading contrast is borderline (4.20:1)

**File:** `src/components/FeedbackVerdict.tsx:12-18`
**Issue:** `colors.error` (`#D64545`) on `background` (`#FFF9F6`) measures 4.20:1. The heading is 20px at weight 600. WCAG's large-text exemption (3:1) needs 18.66px bold, and weight 600 is semibold, which may not qualify. `colors.success` passes at 4.70:1.
**Fix:** Confirm with the design owner. Either use weight `"700"` for the verdict heading or darken the error token (with a deliberate update to `tokens.test.ts`).

### IN-02: Verdict heading has no header role

**File:** `src/components/FeedbackVerdict.tsx:12`
**Issue:** "Correct!" / "Incorrect" is visually a heading but has no `accessibilityRole="header"`, so VoiceOver rotor heading navigation skips it.
**Fix:** Add `accessibilityRole="header"` to the heading `Text`.

### IN-03: `sentenceParts` is an identity wrapper that duplicates `composeSentence`'s join contract

**File:** `src/quiz/sentenceParts.ts:12-14`, `src/quiz/announce.ts:17`
**Issue:** The visual panel joins the sentence through `sentenceParts`, while the announcement joins it through `composeSentence`. Both encode the "before + form + after" rule, so a future change to the join (for example a separator rule) has to be made in two places. `sentenceParts` adds no logic beyond restructuring the object.
**Fix:** Keep one owner of the join rule, for example by having `composeSentence` call `sentenceParts` and concatenate the parts, or document that the two must stay in sync.

### IN-04: The fixture-wide announcement test re-implements the code it tests and uses `any`

**File:** `__tests__/quiz-announce.test.ts:54-73`
**Issue:** The expected string is built with the same template as `buildAnnouncement`, so the test proves little beyond the fixture loading. It also uses `Object.entries<any>` three times; CONVENTIONS.md says to prefer `unknown` plus narrowing. The hard-coded `count === 1200` ties the test to the fixture size, so any fixture regeneration breaks it for reasons unrelated to the code.
**Fix:** Assert invariants instead, such as no double spaces, exactly one space before `translation`, and the form appearing exactly once. Type the fixture with a small interface, and assert `count > 0` or derive the expected count from the fixture.

### IN-05: Using `pointerEvents` as a Pressable prop is deprecated in favor of the style property

**File:** `app/quiz.tsx:249`
**Issue:** RN 0.7x+ deprecates `pointerEvents` as a View prop in favor of `style.pointerEvents`. This is pre-existing, but the line sits in the restructured block.
**Fix:** Use `disabled` (see WR-03) or move it into the style array.

### IN-06: Blank questions already produced by the engine render as standard questions on this screen

**File:** `app/quiz.tsx:188-229`
**Issue:** `generate()` (Phase 41) already emits `questionType: "fill_in_the_blank"` questions whenever remote sentences resolve. The quiz screen never branches on `questionType`, so those questions render as plain conjugation prompts until Phase 43 lands. That is acceptable during development, but any build cut between Phase 42 and Phase 43 would ship that mismatch.
**Fix:** Do not cut a release before Phase 43 ships, or gate blank generation behind a flag until the UI exists.

### IN-07: JSX indentation does not match the new wrapper

**File:** `app/quiz.tsx:165-302`
**Issue:** The new outer `<View style={styles.container}>` wraps the ScrollView and footer, but its children were not re-indented, which makes the nesting hard to read.
**Fix:** Re-indent the ScrollView and footer one level.

---

_Reviewed: 2026-11-08_
_Reviewer: Claude (gsd-code-reviewer)_
_Depth: standard_
