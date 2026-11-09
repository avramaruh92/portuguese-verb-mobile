# Phase 43: Fill-in-the-Blank UI - Pattern Map

**Mapped:** 2026-11-09
**Files analyzed:** 7 (3 new source, 1 new test, 3 modified)
**Analogs found:** 7 / 7

## File Classification

| New/Modified File | Role | Data Flow | Closest Analog | Match Quality |
|-------------------|------|-----------|----------------|---------------|
| `src/components/BlankSentenceCard.tsx` (new) | component | transform (props to view) | `src/components/ExamplePanel.tsx` | exact |
| `src/quiz/blankLabels.ts` (new) | utility (pure) | transform | `src/quiz/announce.ts` (+ `src/quiz/labels.ts` for tables) | exact |
| `__tests__/quiz-blankLabels.test.ts` (new) | test | transform | `__tests__/quiz-announce.test.ts` | exact |
| `app/quiz.tsx` (modify) | screen | request-response / event-driven | itself (question block lines 188-197, reveal block 231-241) | exact |
| `src/components/ExamplePanel.tsx` (modify) | component | transform | itself (lines 19-24) | exact |
| `__tests__/feedback-payload.test.ts` (modify) | test | transform | itself (lines 13-21, 79-86) | exact |
| `src/feedback/payload.ts`, `ReportFeedbackModal.tsx` | n/a | UNCHANGED (D-15) | n/a | n/a |

## Pattern Assignments

### `src/components/BlankSentenceCard.tsx` (component, transform)

**Analog:** `src/components/ExamplePanel.tsx`

**Imports pattern** (lines 1-4): relative imports, no aliases, named export.
```typescript
import { StyleSheet, Text, View } from "react-native";
import { sentenceParts } from "../quiz/sentenceParts";
import type { SentenceSlot } from "../sentences/types";
import { colors, radius, spacing, typography } from "../theme/tokens";
```
Add: `import { composeSentence } from "../sentences/lookup";` and `import { BLANK_RUN, buildBlankLabel } from "../quiz/blankLabels";`.

**Core pattern** (lines 11-27): nested `Text`, highlight child, `testID`.
```typescript
export function ExamplePanel({ sentence, form }: ExamplePanelProps) {
  const parts = sentenceParts(sentence, form);
  return (
    <View testID="example-panel" style={styles.container}>
      <Text style={styles.sentence}>
        {parts.before}
        <Text style={styles.highlight}>{parts.form}</Text>
        {parts.after}
      </Text>
      <Text style={styles.translation}>{sentence.translation}</Text>
    </View>
  );
}
```

**Styles to mirror** (lines 29-57, StyleSheet at module bottom, tokens only):
```typescript
container: { backgroundColor: colors.infoSoft, borderRadius: radius.control, borderLeftWidth: 4,
  borderLeftColor: colors.info, paddingHorizontal: spacing.md, paddingVertical: spacing.md,
  marginTop: spacing.md },   // blank card: use marginTop: spacing.sm instead (UI-SPEC)
highlight: { fontWeight: typography.bodyStrong.fontWeight, textDecorationLine: "underline" },
translation: { ...typography.body, color: colors.text, marginTop: spacing.sm },
```
New style: `blank: { ...typography.body, color: colors.info }`. Omit caption (D-05).

**Branching on `answered`** (from RESEARCH Patterns 1-2): unanswered = container `View` has `accessible`, `accessibilityRole="text"`, `accessibilityLabel={buildBlankLabel(sentence)}`, `accessibilityLanguage="pt-PT"`, child `Text` holds `before` + `<Text style={styles.blank}>{BLANK_RUN}</Text>` + `after`. Answered = container NOT accessible; sentence `Text` `accessible` + `accessibilityLanguage="pt-PT"` + `accessibilityLabel={composeSentence(sentence, form)}` with highlighted `form`; sibling translation `Text` `accessible` + `accessibilityLanguage="en"`. Translation is not mounted before answering (EXMP-06). Put `accessibilityLanguage` on the outer `Text`/`View`, never nested `Text`. Add a code comment at each tag noting the D-14 device-check limitation. Confirm via `npm run typecheck` that `Text` accepts the prop (RESEARCH A1).

---

### `src/quiz/blankLabels.ts` (utility, transform)

**Analog:** `src/quiz/announce.ts`

**Imports + pure-helper shape** (lines 1-18): framework-free, `//` comments citing decision IDs, object-arg for >3 params.
```typescript
import { composeSentence } from "../sentences/lookup";
import type { SentenceSlot } from "../sentences/types";

// D-18 / A11Y-03: the VoiceOver string. ...
export function buildAnnouncement(args: {
  correct: boolean;
  correctAnswer: string;
  sentence: SentenceSlot | undefined;
}): string {
  const { correct, correctAnswer, sentence } = args;
  ...
}
```
**Label tables to reuse** (`src/quiz/labels.ts` lines 3-22): `subjectLabels`, `tenseLabels`, `tenseGrammarNames: Partial<Record<Tense,string>>` (past tenses only; present returns `undefined`).

**Existing meta-row format to keep byte-identical (do not refactor)** (`app/quiz.tsx` 190-196): `{translation} · {tenseLabels[t]}{grammar ? ` (${grammar})` : ""} · {subjectLabels[s]}`.

Exports required: `BLANK_RUN = "______"` (6, `SCREAMING_SNAKE_CASE`), `buildBlankLabel(sentence: SentenceSlot): string` (takes NO `form`, so it cannot leak the answer; trims each side only for the label, handles empty before/after, no `_`), `buildHintLine({ infinitive, translation, tense, subject })` producing `falar (to speak) · Completed past (Pretérito perfeito) · eu`, omitting `(translation)` when empty. No `react-native` imports.

---

### `__tests__/quiz-blankLabels.test.ts` (test, transform)

**Analog:** `__tests__/quiz-announce.test.ts`

**Pattern** (lines 1-30): plain Jest, fixture slot, `toBe` on exact strings, accents byte-for-byte case.
```typescript
import { buildAnnouncement } from "../src/quiz/announce";

const slot = { before: "Eu ", after: " português.", translation: "I speak Portuguese." };

describe("buildAnnouncement", () => {
  it("wrong with sentence", () => {
    expect(buildAnnouncement({ ... })).toBe("Incorrect. The answer is falo. Example: ...");
  });
  it("keeps accents byte-for-byte", () => { /* before = "Nós éramos " ... toContain("estávamos") */ });
});
```
Cases: `buildBlankLabel(slot)` is `"Eu, blank, português."`, contains no `_`, never contains the form; empty `before`/`after` edges; `BLANK_RUN` length 6; `buildHintLine` past tense has grammar name, present has none, empty translation omits `()`.

---

### `app/quiz.tsx` (modify, screen)

**Question block to branch** (lines 188-197):
```tsx
<View style={styles.questionBlock}>
  <Text style={styles.verbHeading}>{question.verb}</Text>
  <Text style={styles.metaRow}>...</Text>
</View>
```
Branch on `question.questionType === "fill_in_the_blank"` (narrows `question.sentence` to non-optional `SentenceSlot`, `src/quiz/types.ts` 22-26). Blank branch: `<Text style={styles.verbHeading}>Complete the sentence</Text>` (reuse `verbHeading` style, marginBottom sm), `<BlankSentenceCard sentence={question.sentence} form={question.correctAnswer} answered={lockedChoice !== null} />`, then hint `<Text style={styles.hintLine}>{buildHintLine({ infinitive: question.verb, translation: currentVerb?.translation ?? "", tense: question.tense, subject: question.subject })}</Text>` with a new `hintLine` style `{ ...typography.body, color: colors.text, marginTop: spacing.sm }` (mirror `metaRow` lines 363-366). Standard branch unchanged.

**Reveal block** (lines 231-241): omit ExamplePanel on blank (D-01); keep verdict, explanation, `onLayout={handleRevealLayout}`.
```tsx
<FeedbackVerdict ... />
{question.questionType !== "fill_in_the_blank" && (
  <ExamplePanel sentence={question.sentence} form={question.correctAnswer} />
)}
{explanation && <ExplanationPanel text={explanation} />}
```
Add imports in the existing block (lines 19-30): `BlankSentenceCard`, `buildHintLine`. Leave `handleSelect`/`buildAnnouncement` (112-126), Report button gating (246-257), and `ReportFeedbackModal` props (267-277) untouched. React Compiler: no ref `.current` reads in render.

---

### `src/components/ExamplePanel.tsx` (modify)

Add only `accessibilityLanguage` on the two Texts (lines 19, 24):
```tsx
<Text style={styles.sentence} accessibilityLanguage="pt-PT">...</Text>
<Text style={styles.translation} accessibilityLanguage="en">{sentence.translation}</Text>
```
No visual change; caption stays untagged. Add D-14 limitation comment.

---

### `__tests__/feedback-payload.test.ts` (modify)

**Fixture + schema round-trip pattern** (lines 13-21, 79-86):
```typescript
const baseParams = { verb: "falar", tense: "present_indicative" as const, subject: "eu" as const,
  correctAnswer: "falo", selectedAnswer: "falas", appVersion: "1.0.0", platform: "ios" as const };
...
expect(feedbackPayloadSchema.safeParse(payload).success).toBe(true);
```
Add case (derive params from a `BlankQuestion` fixture; see `__tests__/quiz-engine-mix.test.ts` for fixture style) with exact equality:
```typescript
expect(Object.keys(payload).sort()).toEqual(
  ["appVersion","correctAnswer","message","platform","selectedAnswer","subject","tense","verb"].sort());
expect(payload.message).not.toContain(slot.before); // no sentence text
```
Do not use `toMatchObject`/`toHaveProperty`.

## Shared Patterns

### Tokens-only styling
**Source:** `src/components/ExamplePanel.tsx` 29-57 and `app/quiz.tsx` 312-418. **Apply to:** `BlankSentenceCard`, new `hintLine` style. `StyleSheet.create` at module bottom; no hex/px except `borderLeftWidth: 4` and `minHeight: 44` precedents.

### Pure helper + unit test
**Source:** `src/quiz/announce.ts` + `__tests__/quiz-announce.test.ts`. **Apply to:** `blankLabels.ts`. No RN imports, named exports, one test file per module, no testing-library.

### Single split owner
**Source:** `src/quiz/sentenceParts.ts` (15-17) and `src/sentences/lookup.ts` `composeSentence` (30-33). **Apply to:** card rendering and answered label. Never trim or normalise `before`/`after` for rendering (EXMP-02).

### Unchanged contracts
`buildAnnouncement` (D-13), `buildFeedbackPayload`, `ReportFeedbackModal`, `FeedbackVerdict`, `ExplanationPanel`, reveal-scroll logic.

## No Analog Found

| File | Role | Data Flow | Reason |
|------|------|-----------|--------|
| (none for files) | | | `accessibilityLanguage` has no existing usage in the repo; follow RESEARCH Patterns 1-2 (verified in RN 0.86.2 source) |

## Metadata

**Analog search scope:** `app/`, `src/components/`, `src/quiz/`, `src/sentences/`, `src/feedback/`, `__tests__/`
**Files scanned:** about 10 read in full
**Pattern extraction date:** 2026-11-09
