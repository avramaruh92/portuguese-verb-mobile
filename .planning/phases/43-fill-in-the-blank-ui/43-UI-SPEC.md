---
phase: 43
slug: fill-in-the-blank-ui
status: approved
shadcn_initialized: false
preset: none
created: 2026-11-09
reviewed_at: 2026-11-09
---

# Phase 43 — UI Design Contract

> Visual and interaction contract for the fill-in-the-blank question block on the Quiz screen (`app/quiz.tsx`). Decisions D-01..D-16 in 43-CONTEXT.md are locked and restated here as the contract. Reuses Phase 42 tokens, spacing, and typography; adds no new tokens.

---

## Design System

| Property | Value |
|----------|-------|
| Tool | none (React Native / Expo; shadcn not applicable) |
| Preset | not applicable |
| Component library | none (React Native core primitives only) |
| Icon library | none |
| Font | System font (San Francisco on iOS), no custom font |
| Tokens | `src/theme/tokens.ts` (`colors`, `spacing`, `radius`, `typography`); no inline hex or pixel values |

---

## Spacing Scale

No new tokens. Values all multiples of 4.

| Token | Value | Usage in this phase |
|-------|-------|---------------------|
| `spacing.sm` | 8px | Heading to sentence card; sentence to translation inside card; card to hint line |
| `spacing.md` | 16px | Sentence card padding (all sides) |
| `spacing.lg` | 24px | Question block `marginBottom` before choices (existing `questionBlock`) |
| `spacing.choiceGap` | 12px | Choices, unchanged |

Exceptions: card left border is 4px (`borderLeftWidth: 4`, same as `ExamplePanel`). Choices keep `minHeight: 44`. Otherwise none.

Question-block vertical rhythm (blank): heading, `sm`, sentence card, `sm`, hint line, `lg`, choices. The card must NOT carry the `marginTop: spacing.md` that `ExamplePanel` has; the blank card gets its own style with `marginTop: spacing.sm` so the gap is heading-to-card = 8px. Reveal block below choices is unchanged (verdict `md`, optional `ExplanationPanel`, `lg` before action row).

---

## Typography

Existing presets only: 3 sizes (14, 16, 20), 2 weights (400, 600). No `lineHeight` override, no `numberOfLines`, no `adjustsFontSizeToFit`; all text wraps and scales with Dynamic Type (A11Y-04).

| Role | Preset | Used for |
|------|--------|----------|
| Heading (20/600) | `typography.heading`, `colors.text` | "Complete the sentence" (same slot and `marginBottom: spacing.sm` as `verbHeading`) |
| Body (16/400) | `typography.body`, `colors.text` | Sentence `before`/`after`, translation, hint line |
| Body strong (16/600) | `fontWeight: typography.bodyStrong.fontWeight` | Highlighted correct form |

Sentence is one outer `<Text>` with nested `<Text>` children so it wraps as a paragraph:
- Unanswered: `{before}` + `<Text style={blank}>{"______"}</Text>` + `{after}`.
- Answered: `{before}` + `<Text style={highlight}>{correctAnswer}</Text>` + `{after}` (`highlight` = weight 600 + `textDecorationLine: "underline"`, colour `colors.text`; bold plus underline, never colour alone).
- `before`/`after` raw: no trimming, no Unicode normalisation (EXMP-02). Form always `question.correctAnswer`, even after a wrong pick (D-02). No strikethrough, no inline wrong form.

Blank run (Claude's discretion, decided): exactly 6 underscore characters, constant for every question and unrelated to answer length (D-07). Blank style: `colors.info` colour, `typography.body` weight (400). It is decorative and hidden from assistive tech by the card's single accessible label.

---

## Color

| Role | Value | Usage |
|------|-------|-------|
| Dominant (60%) | `colors.background` `#FFF9F6` | Screen, footer |
| Secondary (30%) | `colors.surface` `#F1EFED` | Choices, ExplanationPanel, disabled Next |
| Accent (10%) | `colors.primary` `#F2643E` | Enabled Next fill, Exit and report links (unchanged) |
| Info | `colors.infoSoft` fill, `colors.info` accents | Sentence card (before and after answering), blank underscores, card left border |
| Success / Error | `colors.success` / `colors.error` | Verdict and choice fills, unchanged |

Accent reserved for: enabled Next button fill and existing text-link buttons. Nothing added in this phase uses `primary`.

Element assignments:
- Sentence card: `backgroundColor: colors.infoSoft`, `borderLeftWidth: 4`, `borderLeftColor: colors.info`, `borderRadius: radius.control`, padding `spacing.md` all sides. Identical before and after answering (D-05); the card never changes size class abruptly except by gaining the translation line.
- Blank underscores: `colors.info` on `infoSoft` is about 4.3:1. Acceptable because the underscores are a non-text graphical indicator (3:1 threshold) and are not the sole carrier of meaning (the VoiceOver label and the sentence context carry it). Do not use `info` for any real text in this card.
- Sentence and translation text: `colors.text`. Translation uses `colors.text` (matches the shipped `ExamplePanel`; secondary grey on `infoSoft` fails AA).
- Hint line: `colors.text`, `typography.body` (same as `metaRow`).
- "Example" caption: omitted on the blank card (decided; the heading labels the block, D-05). `ExamplePanel` on standard questions keeps its caption.

Destructive: none.

---

## Layout and Structure

Blank question block (replaces `verbHeading` + `metaRow` only when `question.questionType === "fill_in_the_blank"`; standard questions render their current block unchanged):

```
questionBlock (marginBottom lg)
  Text  "Complete the sentence"           heading, marginBottom sm
  BlankSentenceCard                       infoSoft card (testID "blank-sentence-card")
    Text sentence (nested)                before + blank | highlighted form + after
    Text translation                      only after answering, marginTop sm
  Text  hint line                         marginTop sm, body
choices (unchanged geometry)
reveal block (only after answering)
  FeedbackVerdict
  (no ExamplePanel on blank questions, D-01)
  ExplanationPanel (wrong and available)
two-action row, modals, pinned footer: unchanged
```

Rules:
- Choices do not move on answering; the completed sentence replaces the blank in place above them (D-03). Heading and hint line text do not change after answering (D-04).
- The reveal block stays the measured `onLayout` block; the reveal scroll targets verdict/explanation exactly as today. Because the card grows by one translation line above the choices, the choices shift down by that height on answering; the scroll logic already reads live `scrollY`, so no change is needed, but the executor must confirm the verdict is still revealed on a small screen (iPhone SE class) at default and largest Dynamic Type.
- Hint line (D-08): `{translation of infinitive}` format `<infinitive> (<translation>) · <tense label>[ (<grammar name>)] · <subject label>`, e.g. `falar (to speak) · Completed past (Pretérito perfeito) · eu`. Reuse `tenseLabels`, `tenseGrammarNames`, `subjectLabels`; translation from `currentVerb?.translation ?? ""`; omit the parenthesised translation entirely if empty rather than rendering `()`. Build the string in a pure helper so it is unit-tested (the existing meta row may be refactored to share it, but standard output must remain byte-identical).
- Blank questions always have `sentence` (Phase 41 D-13). If it is ever missing, render the standard block (defensive fallback), never a blank card with no sentence.

Components and helpers:
- New `src/components/BlankSentenceCard.tsx`: props `sentence: SentenceSlot`, `form: string`, `answered: boolean`. Uses `sentenceParts`. Named export, `StyleSheet.create` at module scope, tokens only.
- New pure `src/quiz/blankLabels.ts` (no React Native imports): `BLANK_RUN` constant (`"______"`), `buildBlankLabel(sentence)` returning `before` + `"blank"` + `after` composition, `buildHintLine(...)`. Tests in `__tests__/quiz-blankLabels.test.ts`.
- `ExamplePanel.tsx`: add `accessibilityLanguage` only (see Accessibility); no visual change.
- `app/quiz.tsx`: branch the question block; omit `<ExamplePanel/>` from the reveal block when blank (D-01); everything else unchanged.

---

## Interaction and Accessibility

- Unanswered card (D-10): the card `View` is `accessible`, `accessibilityRole="text"`, `accessibilityLanguage="pt-PT"`, `accessibilityLabel` from `buildBlankLabel`, which replaces the blank with the word "blank" at the correct position, e.g. `"Eu, blank, português."` Comma separation yields a pause; the helper must not include underscores and must never contain the answer. Underscore `Text` is not separately exposed (children hidden by the accessible container).
- Answered card (D-11): the card container is NOT a single element. Two accessible elements: the sentence `Text` (`accessible`, `accessibilityLanguage="pt-PT"`, label = `composeSentence(sentence, form)` from `src/sentences/lookup.ts`, e.g. `"Eu falo português."`) and the translation `Text` (`accessible`, `accessibilityLanguage="en"`). This makes the translation a separate focusable element despite RN nested Text limits, since the translation is a sibling `Text`, not nested. Do not use `accessibilityLabel` that duplicates visible text beyond the composed sentence.
- Translation is not rendered, mounted, or announced before answering (EXMP-06).
- Standard `ExamplePanel` (D-12): sentence `Text` gets `accessibilityLanguage="pt-PT"`, translation `Text` gets `accessibilityLanguage="en"`. Caption, choices, verb heading, and the infinitive in the hint are not tagged.
- Announcement (D-13): `buildAnnouncement` unchanged, called from `handleSelect` as today; blank questions get the same "Example: ..." wording.
- Choices keep existing `accessibilityRole`, label, and state. Locked state unchanged.
- Limitation (D-14): if the real-device VoiceOver check shows RN 0.86 ignores `accessibilityLanguage`, keep the props, add a code comment at each use noting the limitation, and record it in the phase VERIFICATION. Not blocking. Fallback for an unintelligible "blank" (split pt-PT before/after plus `en` "blank") is deferred.
- No new animation: the blank-to-form swap is an immediate re-render (consistent with D-17 of Phase 42).
- Report a problem (D-15, D-16): gated and hidden until answered exactly as today; `ReportFeedbackModal` and `buildFeedbackPayload` unchanged; same 4 reasons; payload has exactly 8 keys with no `questionType`, no sentence text, no blank marker.

---

## Copywriting Contract

| Element | Copy |
|---------|------|
| Block heading | "Complete the sentence" |
| Blank (visual) | `______` (6 underscores) |
| Blank (VoiceOver) | the word "blank" in place of the blank, e.g. "Eu, blank, português." |
| Hint line | `<infinitive> (<translation>) · <tense label>[ (<grammar name>)] · <subject label>`, e.g. "falar (to speak) · Present · eu" |
| Translation (after answering) | `sentence.translation`, no prefix, no quotes, no caption |
| Primary CTA | "Next" (unchanged) |
| Verdict | "Correct!" / "Incorrect" + "The answer is **{form}**" (unchanged from Phase 42) |
| Empty state | Not applicable (blank questions always have a sentence) |
| Error state | Not applicable; no new error surface. Missing sentence falls back to the standard block |
| Destructive confirmation | none in this phase (existing exit confirm unchanged) |
| Report / Help | "Report a problem" / "Help us improve" (unchanged) |

---

## Registry Safety

| Registry | Blocks Used | Safety Gate |
|----------|-------------|-------------|
| shadcn official | none | not required (shadcn not applicable) |
| Third-party | none | not applicable |

---

## Token and Test Impact

- No new tokens; `src/theme/tokens.test.ts` unchanged.
- Tests (plain Jest in `__tests__/`): `buildBlankLabel` (blank position, no underscores, never contains the answer, accented text byte-for-byte, leading/trailing spaces of `before`/`after` handled without trimming the raw render), `buildHintLine` (past-tense grammar name present, present tense has none, empty translation omits parentheses, standard meta output unchanged), BLANK-03 key-set test in `__tests__/feedback-payload.test.ts` pinning the 8 keys for a payload built from a blank question.
- Manual: real-device VoiceOver check (A11Y-01, A11Y-05), Dynamic Type at the largest accessibility size on a small screen, and reveal-scroll confirmation on blank questions.

---

## Checker Sign-Off

- [x] Dimension 1 Copywriting: PASS
- [x] Dimension 2 Visuals: PASS
- [x] Dimension 3 Color: PASS
- [x] Dimension 4 Typography: PASS (FLAG: lineHeight left to platform default)
- [x] Dimension 5 Spacing: PASS (FLAG: pre-existing choiceGap 12 / minHeight 44 unchanged)
- [x] Dimension 6 Registry Safety: PASS

**Approval:** approved 2026-11-09
