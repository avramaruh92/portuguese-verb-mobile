# Phase 42: Example Panel & Shared Feedback Layout - Pattern Map

**Mapped:** 2026-11-08
**Files analyzed:** 10 (2 modified, 8 new)
**Analogs found:** 9 / 10

## File Classification

| New/Modified File | Role | Data Flow | Closest Analog | Match Quality |
|---|---|---|---|---|
| `app/quiz.tsx` (modify) | screen | event-driven | itself (current version) | exact |
| `src/components/FeedbackVerdict.tsx` | component | transform (props to view) | `src/components/ExplanationPanel.tsx` | exact |
| `src/components/ExamplePanel.tsx` | component | transform | `src/components/ExplanationPanel.tsx` | exact |
| `src/quiz/announce.ts` | utility (pure) | transform | `src/sentences/lookup.ts` (`composeSentence`) | role-match |
| `src/quiz/sentenceParts.ts` | utility (pure) | transform | `src/sentences/lookup.ts` | role-match |
| `src/quiz/revealScroll.ts` | utility (pure) | transform | `src/quiz/scoring.ts` | role-match |
| `__tests__/quiz-announce.test.ts` | test | n/a | `__tests__/quiz-scoring.test.ts` | exact |
| `__tests__/quiz-sentenceParts.test.ts` | test | n/a | `__tests__/quiz-scoring.test.ts` | exact |
| `__tests__/quiz-revealScroll.test.ts` | test | n/a | `__tests__/quiz-scoring.test.ts` | role-match |
| Reduce Motion subscription (inside `app/quiz.tsx`) | effect | event-driven | `src/components/OfflinePill.tsx` lines 26-37 | role-match |

## Pattern Assignments

### `src/components/ExamplePanel.tsx` and `src/components/FeedbackVerdict.tsx` (component, props to view)

**Analog:** `src/components/ExplanationPanel.tsx` (lines 1-30, complete file)

Imports and structure to copy (named export, props interface, testID, tokens only, `StyleSheet.create` at the bottom):
```tsx
import { StyleSheet, Text, View } from "react-native";
import { colors, radius, spacing, typography } from "../theme/tokens";

interface ExplanationPanelProps { text: string; }

export function ExplanationPanel({ text }: ExplanationPanelProps) {
  return (
    <View style={styles.container} testID="explanation-panel">
      <Text style={styles.text}>{text}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: colors.surface,
    borderRadius: radius.control,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    marginTop: spacing.md,
    marginBottom: spacing.lg,
  },
  text: { ...typography.body, color: colors.textSecondary },
});
```
Adaptations for ExamplePanel (per UI-SPEC):
- Background `colors.infoSoft`, plus `borderLeftWidth: 4` and `borderLeftColor: colors.info`.
- Keep `marginTop: spacing.md`. Do NOT add a bottom margin, because ExplanationPanel supplies its own `marginTop: md`.
- The "Example" caption uses `typography.caption` and `colors.text`, because `info` on `infoSoft` is below AA contrast.
- The sentence is nested `Text`: `{before}<Text style={highlight}>{form}</Text>{after}`. The highlight style is `{ ...typography.bodyStrong, textDecorationLine: "underline" }`.
- The translation uses `typography.body` and `colors.textSecondary`.
- Props: `sentence: SentenceSlot`, `form: string`. testID `example-panel`. Return null if no sentence.
- No `numberOfLines`, no `lineHeight`.

FeedbackVerdict:
- Props: `correct: boolean`, `correctAnswer: string`. testID `feedback-verdict`.
- Heading uses `typography.heading` with `colors.success` or `colors.error`.
- Wrong case body: `The answer is <Text bodyStrong>{correctAnswer}</Text>`.
- `marginTop` is `spacing.md` per UI-SPEC. See Open Question 1 about the doubled gap.
- Gap between heading and body line is `spacing.sm`.

### `src/quiz/announce.ts`, `src/quiz/sentenceParts.ts` (pure utility)

**Analog:** `src/sentences/lookup.ts` (lines 1-2, 22-26). It has no RN imports, uses named exports, `import type`, and `//` comments that cite decision IDs.
```ts
import type { SentenceSlot, Sentences } from "./types";

// Backend join rule: before + conjugations[tense][subject] + after; the
// conjugated word is never inside the slot.
export function composeSentence(slot: SentenceSlot, conjugated: string): string {
  return slot.before + conjugated + slot.after;
}
```
- `announce.ts` should import `composeSentence` from `../sentences/lookup` and `SentenceSlot` from `../sentences/types`.
- Build the string as: head, then `Example: ${composeSentence(...)} ${translation}`. Join with a single space.
- Real fixture data: `after` ends with a period (for example `" a loja cedo."`). So do NOT append an extra "." after the composed sentence. This resolves Open Question 2: join with one space, and the D-18 sample "Eu falo português. I speak Portuguese." matches.
- `sentenceParts(slot, form)` returns `{ before: slot.before, form, after: slot.after }`. Never trim and never normalise Unicode.

### `src/quiz/revealScroll.ts` (pure utility)

**Analog:** `src/quiz/scoring.ts` (a pure function with an args object and no framework imports). Use the `computeRevealScrollY` implementation from 42-RESEARCH.md "Code Examples" (EPS = 1, returns `number | null`, clamped at >= 0).

### Tests (`__tests__/quiz-announce.test.ts`, `quiz-sentenceParts.test.ts`, `quiz-revealScroll.test.ts`)

**Analog:** `__tests__/quiz-scoring.test.ts` (lines 1-40). It uses plain Jest `describe`/`it` with `expect(...).toEqual`, no RNTL, and inline builder helpers.
```ts
import { score } from "../src/quiz/scoring";
import type { QuizSession } from "../src/quiz/types";

function buildSession(correctAnswers: string[]): QuizSession { /* inline builder */ }

describe("score", () => {
  it("returns full marks when ...", () => { expect(score(...)).toEqual({...}); });
});
```
Sentence fixture shape to reuse (line 22 of the same file):
`{ before: "Eu ", after: " todos os dias.", translation: "I x every day." }`.
- Cases for announce: wrong, correct, no sentence, accented text byte-for-byte (for example `português`).
- Cases for sentenceParts: untrimmed `before`/`after`, and the form equals the input.
- Cases for revealScroll: fits, below window, above window, taller than viewport, clamp at 0, epsilon returns null.
- File naming: `quiz-<module>.test.ts`.

### `app/quiz.tsx` (screen, event-driven; modify)

**Analog:** the current file. Keep these parts as they are:
- Imports (lines 1-14). Add `useRef` to the react import, and add `AccessibilityInfo` and `LayoutChangeEvent` types from `react-native`. Add relative imports for the new components and helpers, with no extensions.
- The `useQuizStore` selectors (lines 20-29), `confirmExit`/`onConfirm`/`beforeRemove` effect (lines 33-53), and the modals (lines 178-196).

**Hook placement constraint:** all new hooks (`useRef`, `useEffect`) go above `if (!session) return null;` (line 63).

**Reduce Motion subscription:** copy the `active` flag cleanup pattern from `src/components/OfflinePill.tsx` lines 26-37:
```tsx
useEffect(() => {
  let active = true;
  AccessibilityInfo.isReduceMotionEnabled().then((v) => { if (active) reduceMotionRef.current = v; });
  const sub = AccessibilityInfo.addEventListener("reduceMotionChanged", (v) => { reduceMotionRef.current = v; });
  return () => { active = false; sub.remove(); };
}, []);
```

**Choice handler (replaces `onPress={() => selectAnswer(choice)}` at line 128):**
- Guard first with `if (lockedChoice !== null) return;`.
- Then call `selectAnswer(choice)`.
- Then call `AccessibilityInfo.announceForAccessibilityWithOptions(buildAnnouncement(...), { queue: true })`. The research flags that `queue: true` must be verified on a device.
- Then set `pendingRevealRef.current = true`.
- Never put this in render or an effect, and never read refs in the render body.

**Choice Pressable (A11Y-02):** add to the existing Pressable at lines 126-140:
```tsx
disabled={lockedChoice !== null}
accessibilityRole="button"
accessibilityLabel={choice}
accessibilityState={{ selected: lockedChoice === choice, disabled: lockedChoice !== null }}
```
Do not touch `resolveChoiceStyle` usage.

**Layout restructure:**
- Wrap `<Stack.Screen/>` plus a new root `<View style={styles.container}>` (flex 1, `colors.background`) containing:
  - `ScrollView` with `ref`, `style={{flex:1}}`, `onLayout` (store viewport height in a ref), `onScroll` (store `contentOffset.y` in a ref), `scrollEventThrottle={16}`, and `contentContainerStyle` with `paddingBottom: spacing.lg` (the old `insets.bottom` moves to the footer).
  - A pinned footer `View` after the ScrollView, always rendered, with `backgroundColor: colors.background`, `borderTopWidth: StyleSheet.hairlineWidth`, `borderTopColor: colors.choicePressed`, `paddingHorizontal/paddingTop: spacing.md`, and `paddingBottom: spacing.md + insets.bottom`. Size it by content (no fixed height).
- Inside the ScrollView, in order:
  1. OfflinePill.
  2. Progress row.
  3. Question block.
  4. Choices.
  5. Reveal-block wrapper `View` (direct child of the content container, with `onLayout`), rendered only when `lockedChoice !== null`. It holds `FeedbackVerdict` and `ExamplePanel` (the latter only when `question.sentence`).
  6. `ExplanationPanel` (existing logic, lines 69-72 and 147).
  7. `feedbackRow`.
  8. Modals.
- The reveal wrapper's `onLayout`: if `pendingRevealRef.current`, call `computeRevealScrollY` and `scrollRef.current?.scrollTo({ y, animated: !reduceMotionRef.current })`, then clear the pending flag.

**Next button move (replaces lines 149-159):** the footer button keeps `styles.nextButton` (minHeight 44, `radius.control`, `colors.primary`, centered). Replace the hidden pattern:
```tsx
<Pressable
  disabled={lockedChoice === null}
  onPress={handleAdvance}
  accessibilityRole="button"
  accessibilityLabel="Next"
  accessibilityState={{ disabled: lockedChoice === null }}
  style={({ pressed }) => [
    styles.nextButton,
    lockedChoice === null ? styles.nextButtonDisabled : pressed && { backgroundColor: colors.pressed },
  ]}
>
```
- Remove `nextButtonHidden` and the `pointerEvents` prop on Next.
- New `nextButtonDisabled` style: `backgroundColor: colors.surface`.
- The label colour is `colors.textSecondary` when disabled.

**`handleAdvance` (existing lines 76-82):** add `scrollRef.current?.scrollTo({ y: 0, animated: false })` so the next question does not render mid-scroll (research Pitfall 6).

**Report row (D-03, D-04):** leave lines 161-176 and the `reportButtonHidden` / `pointerEvents` handling unchanged (out of scope). Spacing note: `feedbackRow` has `marginTop: md`. UI-SPEC wants `lg` after the last panel, and ExplanationPanel's `marginBottom: lg` already supplies it. Without an explanation the gap is only `md`; the planner should decide whether to add conditional spacing.

## Shared Patterns

### Tokens only, StyleSheet at module scope
**Source:** `src/components/ExplanationPanel.tsx` and `app/quiz.tsx` styles (lines 202-292).
**Apply to:** all new components and the quiz restructure. Use `colors.*`, `spacing.*`, `radius.*`, `typography.*` (spread `...typography.x`). Exceptions allowed by UI-SPEC: `StyleSheet.hairlineWidth` and `borderLeftWidth: 4`. No new tokens needed (`tokens.test.ts` stays unchanged).

### Framework-free helpers + injected seams
**Source:** `src/sentences/lookup.ts`, `src/quiz/scoring.ts`.
**Apply to:** `announce.ts`, `sentenceParts.ts`, `revealScroll.ts`. No React or React Native imports, named exports only, no barrel files.

### React Compiler ref rule
**Source:** `.planning/codebase/CONVENTIONS.md` (Linting section).
**Apply to:** `app/quiz.tsx`. Ref `.current` is read or written only in handlers and callbacks (`handleSelect`, `onLayout`, `onScroll`, effect callbacks), never in the render body.

### Accessibility on Pressables
**Apply to:** choices and Next (role + label + state, shown above). Report and Help us improve keep their current form.

### Async effect cleanup
**Source:** `src/components/OfflinePill.tsx` lines 26-37 (`let active = true` ... cleanup).

## No Analog Found

| File / Concern | Role | Data Flow | Reason |
|---|---|---|---|
| Pinned footer outside ScrollView | layout | n/a | No existing screen uses a pinned footer (all screens are one ScrollView). Use the RESEARCH.md "ScrollView + pinned footer" pattern. |
| `onLayout` / `scrollTo` / `announceForAccessibility*` usage | screen behaviour | event-driven | No existing use in the codebase. Follow RESEARCH.md flow diagram and pitfalls 1-6. |

## Open Items for the Planner

1. Gap between choices and verdict: `choices.marginBottom: lg` (24) plus verdict `marginTop: md` (16) gives 40. UI-SPEC says `md`. Decide: verdict `marginTop` 0, or accept the larger gap.
2. Gap before the two-action row when there is no explanation: it is only `md` (the example panel has no bottom margin), while UI-SPEC says `lg`.
3. The hidden Report button (opacity 0) may still be VoiceOver-focusable. This is pre-existing and out of scope; flag it only.
4. Device-only checks: VoiceOver announcement delivery (`queue: true`), Dynamic Type at max on a small iPhone, and Reduce Motion instant scroll.

## Metadata

**Analog search scope:** `app/`, `src/components/`, `src/sentences/`, `src/quiz/`, `src/theme/`, `__tests__/`
**Files scanned:** about 12
**Pattern extraction date:** 2026-11-08
