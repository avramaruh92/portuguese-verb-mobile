# Phase 42: Example Panel & Shared Feedback Layout - Research

**Researched:** 2026-11-08
**Domain:** React Native (0.86) post-answer feedback layout, VoiceOver, Dynamic Type
**Confidence:** HIGH (no new packages; APIs verified against installed RN 0.86.2 typings)

<user_constraints>
## User Constraints (from CONTEXT.md)

### Locked Decisions
- Order: wrong = verdict -> example panel -> ExplanationPanel; correct = verdict -> example panel (EXMP-03).
- Highlight = bold + underline, never colour alone; verdict = text + success/error token (EXMP-01, EXMP-04).
- Highlighted form comes from `conjugations[tense][subject]` (== `question.correctAnswer`), never from sentence text. `before`/`after` rendered untrimmed/unnormalised (EXMP-02).
- Translations never appear before answering (EXMP-06).
- Next keeps label, pinned in footer outside scroll area with safe-area padding; scroll-into-view runs from event handler, not render (EXMP-05).
- `announceForAccessibility` called from event handler (A11Y-03).
- D-01 Footer always present, holds only Next; Next visibly disabled before answering with `accessibilityState={{disabled:true}}`; replaces opacity-0/pointerEvents trick; nothing shifts.
- D-02 Same 44pt primary button, full width; footer has `background` fill + thin top divider; bottom padding from `useSafeAreaInsets()`.
- D-03 Report a problem / Help us improve stay as the two-action row at end of scroll content.
- D-04 Gating unchanged (PFDBK-02): Report hidden until answered, Help us improve always visible.
- D-05 Verdict directly under choices, above example panel; choices don't move.
- D-06 Wrong: "Incorrect" bold heading `colors.error`, then "The answer is **{correctAnswer}**".
- D-07 Correct: "Correct!" bold heading `colors.success`; form not repeated.
- D-08 Text only, no glyphs.
- D-09 Verdict shows on every answered question incl. sentence-less; no panel/gap when no sentence.
- D-10 Example card `infoSoft` background (`info` accents), same radius/padding conventions as ExplanationPanel.
- D-11 Caption "Example" above sentence.
- D-12 Sentence = before + highlighted form + after in nested Text (one paragraph); form bold + underlined.
- D-13 Translation below sentence, `textSecondary`, body size, regular.
- D-14 Panel renders only after answering and only when `question.sentence` defined, both question types.
- D-15 Scroll just enough to bring verdict + as much of panel as fits above footer; no scroll if fits; no pin-to-top / scroll-to-end.
- D-16 Animated scroll, instant when Reduce Motion on (`AccessibilityInfo.isReduceMotionEnabled`).
- D-17 No entry animation.
- D-18 One announcement: wrong "Incorrect. The answer is falo. Example: Eu falo português. I speak Portuguese."; correct "Correct! falo. Example: ..."; no-sentence omits "Example: ..."; from a pure unit-tested helper.

### Claude's Discretion
- Spacing between verdict/panel/explanation, divider colour/weight (existing tokens; add token only if needed and update `tokens.test.ts`).
- Disabled Next visual (must be legible, expose `disabled` state).
- Choice a11y labels/states (role `button`, label = choice text, selected/disabled after lock); hint wording open.
- How "fits in view" is measured.
- Component split: presentational components in `src/components/`; pure helpers in plain `.ts` with `__tests__/`.

### Deferred Ideas (OUT OF SCOPE)
None. Phase 43 owns blank-question rendering, A11Y-01, A11Y-05, BLANK-03.
</user_constraints>

<phase_requirements>
## Phase Requirements

| ID | Description | Research Support |
|----|-------------|------------------|
| EXMP-01 | Verdict, sentence with bold+underline form, translation after answering | Nested Text pattern; pure `sentenceParts` helper |
| EXMP-02 | Form from dataset, before/after untrimmed | `question.correctAnswer`; render `before`/`after` raw |
| EXMP-03 | Order verdict -> example -> explanation | JSX order in ScrollView; ExplanationPanel already has its own marginTop |
| EXMP-04 | Text verdict with tokens | `FeedbackVerdict` component |
| EXMP-05 | Pinned footer + handler-driven scroll | Footer outside ScrollView; onLayout-triggered scrollTo; pure offset fn |
| EXMP-06 | No translation before answer | Panel gated on `lockedChoice !== null` |
| EXMP-07 | No sentence = no panel, no gap | Panel owns its own marginTop; conditional render |
| A11Y-02 | Choice role/label/state | `accessibilityRole/Label/State` on Pressable |
| A11Y-03 | VoiceOver announcement | `announceForAccessibility(buildAnnouncement(...))` in handler |
| A11Y-04 | Dynamic Type wrap, Next reachable | No lineHeight/numberOfLines, `minHeight`, scrollable ScrollView, footer grows |
</phase_requirements>

## Summary

This phase is a pure restructure of `app/quiz.tsx` plus two small presentational components and two or three pure helpers. No new dependencies are needed: everything uses RN core (`ScrollView`, `AccessibilityInfo`, nested `Text`, `Pressable`) and existing tokens. The UI-SPEC is approved and complete; research below confirms RN 0.86 API availability and flags the integration traps (React Compiler ref rules, onLayout coordinate spaces, announcement timing, double-fire guard).

Key architectural insight: because the footer is a sibling `View` outside the `ScrollView`, the ScrollView's own `onLayout` height already excludes the footer. "Viewport minus footer height" therefore needs no footer measurement. The reveal-scroll needs only: current scroll offset, ScrollView viewport height, and the y/height of the reveal block (verdict + example panel) inside the content container.

**Primary recommendation:** Wrap verdict + example panel in one `View` (the "reveal block", direct child of the ScrollView content container) with `onLayout`. In the answer handler, set a `pendingReveal` ref; in the block's `onLayout` callback, call a pure `computeRevealScrollY(...)` and `scrollRef.current?.scrollTo(...)`. Track scroll offset with `onScroll` (`scrollEventThrottle={16}`) into a ref. All ref reads happen in callbacks, never in render.

## Architectural Responsibility Map

| Capability | Primary Tier | Secondary Tier | Rationale |
|------------|-------------|----------------|-----------|
| Verdict / example rendering | Screen + presentational components | — | Pure view of `question` + `lockedChoice` |
| Announcement text, sentence parts, scroll offset math | Pure `.ts` helpers (`src/quiz/`) | — | Framework-free, Jest-testable (project convention) |
| Announcement dispatch, scroll trigger | Screen event handler (`app/quiz.tsx`) | — | Required by A11Y-03 / EXMP-05 |
| Answer state | Zustand store (unchanged) | — | `selectAnswer` stays as is |
| Backend | none | — | No network changes |

## Standard Stack

No new packages. Package Legitimacy Audit: not applicable (no installs). [VERIFIED: codebase — all APIs are in installed `react-native` 0.86.2]

| Library | Version | Purpose |
|---------|---------|---------|
| react-native | 0.86.2 | `AccessibilityInfo`, `ScrollView`, `Text`, `Pressable` [VERIFIED: node_modules package.json] |
| react-native-safe-area-context | ~5.7.0 | `useSafeAreaInsets` for footer padding (already used) |
| jest-expo | ~57 | Pure helper tests |

**Don't hand-roll:** announcement composition (reuse `composeSentence` from `src/sentences/lookup.ts`); don't add `@testing-library/react-native`, `react-native-reanimated` scroll animation, or a library bottom-sheet/footer.

## Architecture Patterns

### Flow
```
tap choice -> handleSelect(choice) [event handler]
   |- guard: lockedChoice !== null -> return (no duplicate announce)
   |- selectAnswer(choice)            (store sets lockedChoice)
   |- AccessibilityInfo.announceForAccessibility(buildAnnouncement(...))
   |- pendingRevealRef.current = true
re-render -> verdict + panel mount -> revealBlock.onLayout(e) [callback]
   |- if pendingRevealRef.current: y = computeRevealScrollY({...}); scrollRef.current?.scrollTo({y, animated: !reduceMotionRef.current}); pending=false
ScrollView.onScroll -> scrollYRef.current = e.nativeEvent.contentOffset.y
ScrollView.onLayout  -> viewportHRef.current = e.nativeEvent.layout.height
Footer (outside ScrollView): Next (disabled until lockedChoice !== null)
```

### Recommended files
```
src/quiz/announce.ts        buildAnnouncement({correct, correctAnswer, sentence}) -> string
src/quiz/sentenceParts.ts   sentenceParts(slot, form) -> {before, form, after}
src/quiz/revealScroll.ts    computeRevealScrollY({scrollY, viewportH, blockY, blockH}) -> number | null
src/components/FeedbackVerdict.tsx
src/components/ExamplePanel.tsx
__tests__/quiz-announce.test.ts, quiz-sentenceParts.test.ts, quiz-revealScroll.test.ts
```
(Helpers in `src/quiz/` keep one-folder-per-domain convention; helpers must import no RN. `announce.ts` may import `composeSentence` from `../sentences/lookup` and `SentenceSlot` type — check that `lookup.ts` has no RN imports before reuse; it is pure per Phase 40.)

### Pattern: nested Text highlight (D-12)
```tsx
// Source: RN Text docs (nested text inherits and wraps as one paragraph)
<Text style={styles.sentence}>
  {before}
  <Text style={styles.highlight}>{form}</Text>
  {after}
</Text>
// highlight: { ...typography.bodyStrong, textDecorationLine: "underline", color: colors.text }
```
Nested Text inherits parent font size/colour, so the highlight only needs weight + underline. Do NOT use `{" "}` or template trimming around `before`/`after`; JSX `{before}` renders the string verbatim (JSX text whitespace collapsing only applies to literal JSX text, not expressions).

### Pattern: scroll offset (pure, D-15)
Semantics: block occupies [blockY, blockY+blockH] in content coordinates; visible window is [scrollY, scrollY+viewportH].
- If whole block fits (blockH <= viewportH): target = max(scrollY, blockY + blockH - viewportH) only if block bottom is below the window; also if blockY < scrollY (above window), target = blockY. Return null if no change needed.
- If block taller than viewport: show verdict at top of the block region — target = blockY (verdict top visible, panel as much as fits). Never pin verdict to top when the block fits.
- Clamp at >= 0. Use a small epsilon (e.g. 1px) so floating-point layout values don't trigger a no-op scroll.
Note: the verdict's `marginTop: spacing.md` is part of layout above the block; if the verdict/panel carry their own marginTop, wrap them in the reveal `View` and measure its onLayout (margins of children inside a wrapper with no margin of its own are inside the wrapper's box only if the wrapper has padding; React Native does not collapse margins, so children margins are inside the parent's measured height). [ASSUMED: RN Yoga does not collapse margins — widely true; confirm in device run]

### Pattern: ScrollView + pinned footer
```tsx
<View style={{ flex: 1, backgroundColor: colors.background }}>
  <ScrollView ref={scrollRef} style={{ flex: 1 }} onLayout=... onScroll=... scrollEventThrottle={16}
     contentContainerStyle={{ paddingHorizontal: spacing.md, paddingTop: spacing.lg, paddingBottom: spacing.lg }}>
  ...
  </ScrollView>
  <View style={[styles.footer, { paddingBottom: spacing.md + insets.bottom }]}> <Next/> </View>
</View>
```
Place the root `View` inside the existing Fragment after `Stack.Screen`. `styles.container` (flex:1, background) moves to the root View; ScrollView keeps `flex: 1`. The ScrollView must not have `contentInsetAdjustmentBehavior` surprises: Expo Router Stack with header shown already offsets content, as today.

### Pattern: choice a11y (A11Y-02)
```tsx
<Pressable
  disabled={lockedChoice !== null}
  accessibilityRole="button"
  accessibilityLabel={choice}
  accessibilityState={{ selected: lockedChoice === choice, disabled: lockedChoice !== null }}
```
Caution: `Pressable disabled` blocks `onPress` (good: second tap can't re-fire; store also guards). Disabled Pressable on iOS exposes "dimmed" automatically. With `disabled` prop set, `accessibilityState.disabled` is also derived by Pressable, but passing it explicitly is harmless; keep `selected` explicit. Colour styling from `resolveChoiceStyle` unchanged (note: pressed arg is irrelevant when locked).

### Pattern: Next button
```tsx
<Pressable disabled={lockedChoice === null} onPress={handleAdvance}
  accessibilityRole="button" accessibilityLabel="Next"
  accessibilityState={{ disabled: lockedChoice === null }}
  style={({pressed}) => [styles.next, lockedChoice === null ? styles.nextDisabled : pressed && {backgroundColor: colors.pressed}]}>
```
Note the existing code applies `pointerEvents` as a Pressable prop; remove it. Also the Report button keeps its opacity-0 hide for now (D-04 unchanged) but `pointerEvents` as a prop on Pressable is deprecated-style in RN 0.7x+ (prop form still works; style form preferred). Leave as is — out of scope — but hidden Report remains focusable by VoiceOver while opacity 0 [ASSUMED]; consider `accessibilityElementsHidden`/`importantForAccessibility` only if trivial. Flag, don't expand scope.

### Anti-patterns
- Reading `scrollYRef.current`/`pendingRevealRef.current` in the render body (React Compiler lint error). Reads only inside callbacks/handlers.
- `useEffect` keyed on `lockedChoice` to scroll/announce: violates EXMP-05/A11Y-03 "from event handler".
- `numberOfLines`, `adjustsFontSizeToFit`, fixed `height`, `lineHeight` on new text.
- Computing highlight form from sentence text; always pass `question.correctAnswer`.
- Announcing a second time on a re-render or repeat tap (guard by `lockedChoice !== null` before the store call, using the value from the render closure or `useQuizStore.getState()`).

## Common Pitfalls

1. **Announcement preempted by VoiceOver.** On iOS, `announceForAccessibility` immediately after a tap can be interrupted by VoiceOver speaking the pressed element's new state ("dimmed"). Mitigation: use `announceForAccessibilityWithOptions(text, { queue: true })` (iOS-only, exists in RN 0.86 typings [VERIFIED: AccessibilityInfo.d.ts]); `priority: 'high'` also exists but interrupts; prefer `queue: true`. Android ignores options. Must be verified on a real device (cannot be unit tested). Keep `buildAnnouncement` pure; the dispatch is a one-liner in the handler.
2. **onLayout coordinate space.** `onLayout` `y` is relative to the parent (the ScrollView content container) only if the block is a direct child; do not nest it inside another positioned wrapper.
3. **onLayout fires once on mount and again on height change** (e.g. Dynamic Type or rotation). Clear `pendingReveal` after the first use so later relayouts don't re-scroll.
4. **Reduce Motion is async.** Do not `await` inside the handler before announce. Subscribe once: `useEffect` -> `AccessibilityInfo.isReduceMotionEnabled().then(v => ref.current = v)` plus `addEventListener("reduceMotionChanged", ...)` with cleanup (follow OfflinePill `active` flag pattern). Writing a ref inside an effect callback/promise is allowed; only render-time access is forbidden. [CITED: reactnative.dev AccessibilityInfo docs]
5. **Hooks before early returns.** `quiz.tsx` returns null on `!session`/`!question` after hooks; new hooks (`useRef`, `useEffect`) must be placed above those returns.
6. **Stale scroll after advance.** When Next advances, `lockedChoice` resets; the ScrollView keeps its old scroll offset, so the next question may render scrolled down. Add `scrollRef.current?.scrollTo({ y: 0, animated: false })` in `handleAdvance` (handler, allowed) — otherwise the learner lands mid-screen on the next question. This is an existing-behaviour regression risk introduced by longer content; high value to include.
7. **Footer overlap on tall content / keyboard**: no TextInput on this screen; modals are separate. Fine.
8. **Smallest supported iPhone + largest Dynamic Type** (iPhone SE class, ~375x667, accessibility XXXL ~ 3.1x scale on body text): header + progress + question block + 4 choices already exceed the viewport; ScrollView handles it. Footer with Next at 3x is ~ 44 -> ~60+ high plus padding; footer must size by content (no fixed height) so ScrollView keeps usable space. Optionally cap footer Next text with `maxFontSizeMultiplier` — NOT recommended: A11Y-04 wants scaling; leave default `allowFontScaling` true.
9. **Underline + bold on nested Text** renders fine on iOS; underline in Text spanning wrap lines underlines each fragment. OK.
10. **ExplanationPanel margins**: it has `marginTop: md, marginBottom: lg`; the spec says the example panel has marginTop md and no bottom margin. Keep ExplanationPanel unchanged. When no explanation, the gap before the two-action row is the example panel (no bottom margin) + feedbackRow `marginTop: md` — UI-SPEC says `lg` between last panel and row; add `marginTop: spacing.lg`?? Note feedbackRow already has marginTop md; adjust deliberately (planner decision) and note that when explanation present its marginBottom lg already supplies it, so avoid doubling (md+lg). Suggest wrapping: row marginTop md stays; example panel `marginBottom` none; accept md when no explanation OR add conditional. Flag for planner to settle against UI-SPEC.
11. **Old Next position:** Next was inside the ScrollView above the row; moving it removes `choices.marginBottom` interplay — choices `marginBottom: lg` stays, and verdict uses `marginTop: md` on top of that (total 40px). UI-SPEC says "choices, md, verdict": reduce choices marginBottom? Today's layout needs choices marginBottom lg before Next/explanation. Planner: when answered, gap = lg + md; either accept or set verdict marginTop to 0 (lg already gives space). Decide explicitly; recommend verdict marginTop 0 since choices marginBottom lg already separates, but UI-SPEC says md. Raise as Open Question 1.

## Code Examples

### buildAnnouncement (pure)
```ts
import { composeSentence } from "../sentences/lookup";
import type { SentenceSlot } from "../sentences/types";

export function buildAnnouncement(args: {
  correct: boolean; correctAnswer: string; sentence: SentenceSlot | undefined;
}): string {
  const head = args.correct
    ? `Correct! ${args.correctAnswer}.`
    : `Incorrect. The answer is ${args.correctAnswer}.`;
  if (!args.sentence) return head;
  return `${head} Example: ${composeSentence(args.sentence, args.correctAnswer)}. ${args.sentence.translation}`;
}
```
Edge: if the sentence/translation already ends with punctuation, output has ".." (e.g. "Eu falo português.. I speak..."). Decide in tests: D-18 example reads "Eu falo português. I speak Portuguese." — implies composed sentence ends with its own period and no extra "." added. Recommended: do not append "." after the composed sentence; join with a single space; test with real fixture data (`__tests__/fixtures/content-verbs-v1.2*` / `contract-fixture-v1.2.test.ts`) to check whether `after` ends with punctuation. Open Question 2.

### computeRevealScrollY (pure)
```ts
export function computeRevealScrollY(a: { scrollY: number; viewportH: number; blockY: number; blockH: number }): number | null {
  const EPS = 1;
  const blockBottom = a.blockY + a.blockH;
  const winBottom = a.scrollY + a.viewportH;
  let target = a.scrollY;
  if (a.blockH > a.viewportH) target = a.blockY;                 // too tall: show verdict top
  else if (blockBottom > winBottom) target = blockBottom - a.viewportH;
  else if (a.blockY < a.scrollY) target = a.blockY;
  target = Math.max(0, target);
  return Math.abs(target - a.scrollY) < EPS ? null : target;
}
```
Clamp max is handled natively (scrollTo beyond content end clamps on iOS).

### Reduce-motion subscription
```tsx
useEffect(() => {
  let active = true;
  AccessibilityInfo.isReduceMotionEnabled().then((v) => { if (active) reduceMotionRef.current = v; });
  const sub = AccessibilityInfo.addEventListener("reduceMotionChanged", (v) => { reduceMotionRef.current = v; });
  return () => { active = false; sub.remove(); };
}, []);
```
[VERIFIED: `isReduceMotionEnabled` in AccessibilityInfo.d.ts line 71]

## State of the Art

| Old | Current | Impact |
|-----|---------|--------|
| opacity-0 + pointerEvents hiding Next | disabled Pressable + accessibilityState | VoiceOver no longer focuses invisible control |
| `AccessibilityInfo.announceForAccessibility` only | `announceForAccessibilityWithOptions({queue})` iOS | more reliable delivery after tap |

## Assumptions Log

| # | Claim | Section | Risk if Wrong |
|---|-------|---------|---------------|
| A1 | Yoga does not collapse margins, so child margins inside the reveal wrapper are within its measured box | Patterns | Scroll offset a few px off; low |
| A2 | Hidden (opacity 0) Report button is still VoiceOver-focusable | Next button note | Pre-existing; optional fix |
| A3 | `queue: true` makes iOS announcement survive the post-tap focus speech | Pitfall 1 | Announcement truncated; verify on device |
| A4 | Smallest supported iPhone ≈ 375x667 | Pitfall 8 | Test device choice |

## Open Questions (RESOLVED)

1. **Gap choices -> verdict**: `choices.marginBottom: lg` (24) plus verdict `marginTop: md` (16) = 40 vs UI-SPEC "md". Recommend: planner picks verdict marginTop 0 (keeping today's lg spacing) or reduces choices margin only when answered; either keeps "choices don't move" (D-05) because spacing is below them.
   - **RESOLVED (42-03):** `choices.marginBottom: lg` removed; `FeedbackVerdict` keeps `marginTop: spacing.md`, so the gap is exactly md per UI-SPEC.
2. **Announcement punctuation**: check real sentence data for trailing punctuation in `after` to avoid ".." (see Code Examples).
   - **RESOLVED (42-02):** all fixture `after` strings end in `.`, `!` or `?`; `buildAnnouncement` joins sentence and translation with a single space and appends no extra ".".
3. **Last-question Next label**: spec says unchanged ("Next").
   - **RESOLVED (42-03):** label stays "Next" on every question, including the last (EXMP-05 / D-01).

## Environment Availability

Code-only; no new external deps. Real-device VoiceOver + Dynamic Type verification requires a physical iPhone or Simulator (Accessibility Inspector); Simulator does not speak announcements.

## Validation Architecture

### Test Framework
| Property | Value |
|----------|-------|
| Framework | Jest via jest-expo ~57, plain unit tests (no RNTL) |
| Config file | `package.json` `"jest": { "preset": "jest-expo" }` |
| Quick run command | `npx jest __tests__/quiz-announce.test.ts __tests__/quiz-sentenceParts.test.ts __tests__/quiz-revealScroll.test.ts __tests__/quiz-choice-style.test.ts` |
| Full suite command | `npm test && npm run typecheck && npm run lint` |

### Phase Requirements -> Test Map
| Req ID | Behavior | Test Type | Command | Exists? |
|--------|----------|-----------|---------|---------|
| EXMP-01/04 | Announcement/verdict text for wrong/correct | unit | `npx jest __tests__/quiz-announce.test.ts` | Wave 0 |
| EXMP-02 | sentenceParts keeps before/after untrimmed, form == correctAnswer, accents byte-for-byte | unit | `npx jest __tests__/quiz-sentenceParts.test.ts` | Wave 0 |
| EXMP-03/06/07 | Ordering, translation gating, no-gap | manual (device) + grep check that panel is gated on `lockedChoice !== null && question.sentence` | manual / `npm run typecheck` | manual |
| EXMP-05 | Offset math (fits, below, above, taller than viewport, clamp, epsilon) | unit | `npx jest __tests__/quiz-revealScroll.test.ts` | Wave 0 |
| EXMP-05 | Scroll/announce not in render | lint (react-compiler rules) | `npm run lint` | exists |
| A11Y-02 | Choice role/label/state | manual VoiceOver; props verified by code review | manual | manual |
| A11Y-03 | Announcement string (wrong/correct/no-sentence/accents) | unit | quiz-announce test | Wave 0 |
| A11Y-04 | Largest Dynamic Type on small iPhone, no clipping, Next reachable | manual (Simulator Settings > Larger Text) | manual | manual |

Manual-only justification: no RNTL / render tests by project convention; VoiceOver speech and layout are device behaviours.

### Sampling Rate
- Per task commit: quick run command
- Per wave merge: full suite
- Phase gate: full suite green + manual checklist (VoiceOver announcement heard once; Dynamic Type max on iPhone SE-size simulator; Reduce Motion on = instant scroll; sentence-less question shows verdict only; offline fallback path)

### Wave 0 Gaps
- [ ] `__tests__/quiz-announce.test.ts`
- [ ] `__tests__/quiz-sentenceParts.test.ts`
- [ ] `__tests__/quiz-revealScroll.test.ts`
(No framework install needed.)

## Security Domain

| ASVS | Applies | Control |
|------|---------|---------|
| V5 Input Validation | minimal | No new input; sentence data already Zod-validated at fetch boundary (Phase 40). Rendered as `Text` children only (no HTML/WebView, no injection surface) |
| V2/V3/V4/V6 | no | No auth, sessions, crypto, network changes |

Threat: malicious/odd remote strings -> rendered as plain Text; announcement is plain string. No mitigation beyond existing schema validation.

## Project Constraints (from CLAUDE.md / CONVENTIONS.md)
- Tokens only; no inline hex/pixel values; `StyleSheet.create` at module scope. (Exception: `StyleSheet.hairlineWidth`, `borderLeftWidth: 4` per UI-SPEC.)
- React Compiler: no ref `.current` reads/writes during render.
- Named exports in `src/`; default export only for `app/` screens; no barrel files; relative imports without extensions.
- `Pressable`s need `accessibilityRole` and `accessibilityLabel`.
- No `console.*`; no new eslint-disable without comment.
- Tests in `__tests__/<domain>-<module>.test.ts`; logic in framework-free `.ts`; `noUncheckedIndexedAccess` on.
- Do not change `src/quiz/choiceStyle.ts` or tokens (UI-SPEC); if tokens change, update `src/theme/tokens.test.ts`.
- GSD workflow enforcement: edits only via GSD execute.

## Sources
- [VERIFIED] `/Users/avi/portuguese-verb/portuguese-verb-mobile/node_modules/react-native/Libraries/Components/AccessibilityInfo/AccessibilityInfo.d.ts` (announceForAccessibility, announceForAccessibilityWithOptions {queue, priority}, isReduceMotionEnabled)
- [VERIFIED] `Libraries/Text/Text.d.ts` (`allowFontScaling`, `maxFontSizeMultiplier`)
- [VERIFIED] codebase: `app/quiz.tsx`, `src/store/useQuizStore.ts`, `src/sentences/lookup.ts`, `src/sentences/types.ts`, `src/quiz/types.ts`, `src/theme/tokens.ts`
- Phase 42 CONTEXT and UI-SPEC (locked)
- Not fetched this session: reactnative.dev docs (API surface cross-checked against installed typings instead); iOS announcement-queue behaviour is [ASSUMED] pending device test

## Metadata
**Confidence:** Stack HIGH (no new deps); Architecture HIGH; Pitfalls MEDIUM (iOS announcement timing, margin measurement need device confirmation)
**Research date:** 2026-11-08 **Valid until:** 30 days
