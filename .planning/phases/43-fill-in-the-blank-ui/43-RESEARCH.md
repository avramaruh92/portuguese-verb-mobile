# Phase 43: Fill-in-the-Blank UI - Research

**Researched:** 2026-11-09
**Domain:** React Native 0.86.2 (Fabric, iOS) accessibility and text layout; pure-helper testing
**Confidence:** HIGH on code structure and RN iOS source behaviour; MEDIUM on real VoiceOver output (device check pending)

<user_constraints>
## User Constraints (from CONTEXT.md)

### Locked Decisions
D-01..D-16 in `43-CONTEXT.md` are locked. Key points the planner must honour:
- D-01: on blank questions `ExamplePanel` is NOT rendered in the reveal block; the question block turns into the completed sentence plus translation. Standard questions keep `ExamplePanel`.
- D-02: blank always fills with `question.correctAnswer`, highlighted (bold + underline), even on a wrong pick.
- D-03/D-04: card stays above the choices; heading "Complete the sentence" and hint line unchanged after answering.
- D-05: same `infoSoft` card before and after answering; no "Example" caption on the blank card.
- D-06/D-07: blank is a constant run of ~6 underscores inside nested `Text` (UI-SPEC fixes it at exactly 6).
- D-08/D-09: hint line `infinitive (translation) · tense [(grammar name)] · subject`; order: heading, card, hint, choices.
- D-10: unanswered card is ONE accessible element, label with "blank", `accessibilityLanguage="pt-PT"`, never contains the answer.
- D-11: answered: completed sentence (`pt-PT`) and translation (`en`) are separate elements.
- D-12: language tags on blank card and standard `ExamplePanel` only. Not choices, verb heading, hint.
- D-13: `buildAnnouncement` unchanged. D-14: if device shows tag ignored, keep props, document, do not block.
- D-15/D-16: `buildFeedbackPayload` and `ReportFeedbackModal` unchanged; 8-key key-set test for a blank-question payload.

### Claude's Discretion
Underscore count and colour (UI-SPEC decided 6, `colors.info`); caption omitted; component split; how `app/quiz.tsx` branches; how translation is made separately focusable.

### Deferred Ideas (OUT OF SCOPE)
Tagging choices/verb heading/hint infinitive; a sentence-specific feedback reason; split pt-PT/en "blank" elements (fallback only after a device check).
</user_constraints>

<phase_requirements>
## Phase Requirements

| ID | Description | Research Support |
|----|-------------|------------------|
| BLANK-01 | Heading, one wrapping blank, hint line | Nested `Text` pattern; `buildHintLine` pure helper reusing `labels.ts` |
| BLANK-02 | Blank becomes completed sentence, form highlighted, plus translation, shared layout | `BlankSentenceCard` `answered` prop; omit `ExamplePanel` for blank (D-01) |
| BLANK-03 | Report works; 8 keys, no `questionType` | No code change; add key-set test using exact `Object.keys` equality |
| A11Y-01 | VoiceOver says "blank", never the answer early | `buildBlankLabel` pure helper; accessible container with explicit label |
| A11Y-05 | `pt-PT` / `en` tags, device verified | `accessibilityLanguage` verified in RN 0.86.2 iOS source; device check manual |
</phase_requirements>

## Summary

This phase is almost entirely presentational plus two pure helpers. No new packages are needed (`npm install` nothing). The stack is already in the repo: RN 0.86.2, Expo SDK 57, Jest `jest-expo`. The only real unknown was whether `accessibilityLanguage` works on iOS Fabric `Text`. Reading the installed RN 0.86.2 source shows it does, on the Text view itself: `RCTParagraphComponentAccessibilityProvider.mm` line 69 sets `firstElement.accessibilityLanguage = _view.accessibilityLanguage` for the element covering the whole paragraph, and the element's label is `_view.accessibilityLabel` when non-empty, else the attributed string text. `RCTViewComponentView.mm` (lines 406-410) applies the prop to the view's accessibility element for `View`s. So the tag works on a `Text` with or without an explicit `accessibilityLabel`, and on an accessible `View` container. [VERIFIED: grep of node_modules/react-native 0.86.2 source]

Nested (virtual) `Text` is NOT a native view: it only contributes attributed-string runs to the parent paragraph. Grep found no per-run language attribute (no `SpeechLanguage` anywhere in `React/` or `ReactCommon/`). So a language tag on a nested `Text` is ineffective; tag the OUTER `Text` or the container. This fits the design: the sentence is one outer `Text` (tagged `pt-PT`), the translation is a sibling `Text` (tagged `en`), so each is its own VoiceOver element. [VERIFIED: source grep] That VoiceOver actually switches voice at runtime is still a device check (A11Y-05 allows documenting a limitation).

**Primary recommendation:** Build `BlankSentenceCard` as a `View` whose children differ by state: unanswered = the `View` itself is `accessible` with `accessibilityLabel={buildBlankLabel(sentence)}` and `accessibilityLanguage="pt-PT"`; answered = `View` not accessible, child sentence `Text` (`accessible`, label from `composeSentence`, `pt-PT`) and sibling translation `Text` (`accessible`, `en`). Add `accessibilityLanguage` to the two `Text`s in `ExamplePanel`. Add `buildBlankLabel`/`buildHintLine`/`BLANK_RUN` in `src/quiz/blankLabels.ts` with plain Jest tests.

## Architectural Responsibility Map

| Capability | Primary Tier | Secondary Tier | Rationale |
|------------|-------------|----------------|-----------|
| Blank card rendering, wrap | Client UI (`src/components/BlankSentenceCard.tsx`) | - | Pure presentation |
| VoiceOver label / hint string | Client pure logic (`src/quiz/blankLabels.ts`) | - | Framework-free, unit-testable (project convention) |
| Question-type branching | Client screen (`app/quiz.tsx`) | - | Existing screen owns the question block |
| Feedback payload | Client pure logic (`src/feedback/payload.ts`) | Backend contract | Unchanged; key-set test only |
| Language tagging | Client UI props | iOS VoiceOver | Props only; OS applies voice |

## Standard Stack

No new libraries. Everything uses what is installed. [VERIFIED: package.json / STACK.md]

| Library | Version | Purpose |
|---------|---------|---------|
| react-native | 0.86.2 | `Text`, `View`, `accessibilityLanguage` |
| jest-expo | ~57.0.2 | Plain unit tests in `__tests__/` |
| zod | ^4.4.3 | Existing feedback schema (key-set test can also use `feedbackPayloadSchema`) |

**Installation:** none. **Package Legitimacy Audit:** no external packages installed in this phase; slopcheck not applicable.

## Architecture Patterns

### Data flow
```
quiz store (session.questions[i])
  -> app/quiz.tsx branches on question.questionType
     standard: verbHeading + metaRow (unchanged)
     blank:    heading "Complete the sentence"
               -> BlankSentenceCard(sentence, form=correctAnswer, answered=lockedChoice!==null)
                    uses sentenceParts (split) + blankLabels (label) + composeSentence (answered label)
               -> hint line <- buildHintLine(...)
  -> choices (unchanged) -> reveal block: FeedbackVerdict, [ExamplePanel only if standard], ExplanationPanel
  -> handleSelect -> buildAnnouncement (unchanged)
  -> ReportFeedbackModal -> buildFeedbackPayload (unchanged, 8 keys)
```

### Recommended structure
```
src/quiz/blankLabels.ts            # BLANK_RUN, buildBlankLabel, buildHintLine (no RN imports)
src/components/BlankSentenceCard.tsx
__tests__/quiz-blankLabels.test.ts
__tests__/feedback-payload.test.ts # add key-set test
```

### Pattern 1: Unanswered card as a single labelled element
```tsx
// Container is the one accessible element; underscore children are swallowed by it.
<View
  testID="blank-sentence-card"
  accessible
  accessibilityRole="text"
  accessibilityLabel={buildBlankLabel(sentence)}
  accessibilityLanguage="pt-PT" // A11Y-05: iOS honours this on View; device-verify (D-14)
  style={styles.card}
>
  <Text style={styles.sentence}>
    {parts.before}<Text style={styles.blank}>{BLANK_RUN}</Text>{parts.after}
  </Text>
</View>
```
`accessible` View with an explicit label makes VoiceOver read that label and ignore child text, so underscores are never spoken. [CITED: RN accessibility docs; consistent with `RCTViewComponentView` source]

### Pattern 2: Answered card as two sibling elements
```tsx
<View testID="blank-sentence-card" style={styles.card}>
  <Text accessible accessibilityLanguage="pt-PT"
        accessibilityLabel={composeSentence(sentence, form)} style={styles.sentence}>
    {parts.before}<Text style={styles.highlight}>{parts.form}</Text>{parts.after}
  </Text>
  <Text accessible accessibilityLanguage="en" style={styles.translation}>
    {sentence.translation}
  </Text>
</View>
```
Rendering the translation `Text` only when `answered` satisfies EXMP-06 (not mounted, so not focusable or announced). Switching the container from `accessible` to not-accessible must happen by branching on `answered` (render different prop sets), since a container with `accessible` true would swallow the two children. Note `accessible` defaults true for `Text` on iOS anyway, but keep it explicit.

### Pattern 3: Pure helpers
```ts
export const BLANK_RUN = "______"; // 6, constant (D-07)
export function buildBlankLabel(s: SentenceSlot): string
// before + "blank" + after with comma pauses, e.g. "Eu, blank, português."
```
Design details for the planner (decide in the helper, test them):
- `before`/`after` are raw and may carry trailing/leading spaces and trailing punctuation (`"Eu "`, `" português."`). For the label, trim each side and strip a trailing comma/space, then join with ", ". Do not mutate the raw strings used for rendering (EXMP-02). Handle empty `before` (blank at sentence start: `"blank, português."`) and empty `after` without leaving dangling ", ".
- The label must be built from `before`/`after` only; never take `form` as an argument, so it cannot leak the answer by construction (type-level guarantee). Test: for a fixture, assert label does not contain the correct form, no `_`.
- `buildHintLine({ infinitive, translation, tense, subject })`: omit `(translation)` when empty. Standard meta row format is `translation · tense (grammar) · subject` with no infinitive, so the hint is a distinct string. Do not refactor the existing meta row unless output stays byte-identical (UI-SPEC allows, not requires). Recommendation: leave the meta row alone; share only the tense/subject segment if trivial.

### Branching in `app/quiz.tsx`
Narrow with the union: `question.questionType === "fill_in_the_blank"` gives `question.sentence: SentenceSlot` (non-optional) from `src/quiz/types.ts`. Defensive fallback per UI-SPEC: render the standard block if sentence missing is unreachable at type level for blank, so no runtime branch needed beyond the discriminant. Reveal block: `{question.questionType !== "fill_in_the_blank" && <ExamplePanel .../>}`. React Compiler rules apply: no ref reads during render.

### Anti-Patterns
- Putting `accessibilityLanguage` on nested `Text` (no effect; no native view).
- Exposing underscores via an unlabelled `Text` (VoiceOver reads "underscore underscore...").
- Fixing the blank width per answer (leaks length, violates D-07).
- Using a `View` pill for the blank (can't wrap inside `Text`).
- Rendering the translation `Text` hidden before answering (must not be mounted).

## Don't Hand-Roll

| Problem | Don't Build | Use Instead |
|---------|-------------|-------------|
| Sentence split | New before/form/after logic | `sentenceParts` (single owner) |
| Completed string | Manual concat | `composeSentence` (`src/sentences/lookup.ts`) |
| Tense/subject labels | New tables | `tenseLabels`, `tenseGrammarNames`, `subjectLabels` |
| Payload | Blank-specific payload builder | `buildFeedbackPayload` unchanged |
| Language voice switching | Splitting strings into fake elements | `accessibilityLanguage` prop |

## Common Pitfalls

1. **Language tag on a nested Text does nothing.** Tag the outer `Text`/`View`. Warning sign: tag added only on the highlight `Text`.
2. **Container `accessible` swallows children after answering.** If the same `View` stays `accessible`, the translation is not separately focusable. Branch props on `answered`.
3. **Answer leaks in the label.** Unanswered label must not use `correctAnswer`; also the `accessibilityLabel` on the container must not be reused post-answer (stale label). Branching on `answered` handles it.
4. **Comma/space artefacts in the label.** Raw `before` ends with a space; naive concat gives "Eu , blank , português." Test fixtures with real accented sentences and empty-edge cases.
5. **Hint line `()`** when translation empty (`currentVerb` undefined offline/transitional): omit parentheses.
6. **Reveal scroll on small screens.** The card gains a translation line above the choices, shifting choices down at answer time; verify the verdict is still revealed at iPhone SE class and largest Dynamic Type (existing `revealScroll` reads live scrollY). Manual check.
7. **Announcement races VoiceOver focus.** `buildAnnouncement` is unchanged and already called from the event handler; do not add a second announcement.
8. **Key-set test must assert exact equality**, not `toMatchObject`/`toHaveProperty`, so an added `questionType` fails: `expect(Object.keys(payload).sort()).toEqual([...8 keys].sort())`.
9. **Tests importing RN**: keep `blankLabels.ts` free of `react-native` imports; test the component only by type-check, not rendering.

## Code Examples

BLANK-03 key-set test (add to `__tests__/feedback-payload.test.ts`):
```ts
it("blank-question payload has exactly the 8 locked keys and no questionType", () => {
  const p = buildFeedbackPayload({ ...baseParams, reason: "wrong_answer", freeText: "" });
  expect(Object.keys(p).sort()).toEqual(
    ["appVersion","correctAnswer","message","platform","selectedAnswer","subject","tense","verb"].sort(),
  );
  expect(feedbackPayloadSchema.safeParse(p).success).toBe(true);
});
```
Build the params from an actual `BlankQuestion` fixture (verb/tense/subject/correctAnswer from the question) so the test reflects the blank path, and assert the message contains no sentence text.

## State of the Art

| Item | Status |
|------|--------|
| `accessibilityLanguage` | iOS-only in practice; declared in `ViewAccessibility.d.ts` (RN 0.86.2), implemented in Fabric `RCTViewComponentView` and paragraph provider. Android has no VoiceOver-equivalent mapping in this phase's scope (iOS-first). [VERIFIED: source] |

## Assumptions Log

| # | Claim | Section | Risk if Wrong |
|---|-------|---------|---------------|
| A1 | `Text` forwards `accessibilityLanguage` through `...restProps` to the native paragraph (Text.js builds `processedProps` from `restProps`; prop is not listed in `TextProps.js`) | Summary | Tag silently dropped on `Text`; mitigate by `npm run typecheck` accepting the prop and the device check. If dropped, wrap sentence in an accessible `View` carrying the tag |
| A2 | VoiceOver pronounces the English word "blank" intelligibly under the pt-PT voice | Pattern 1 | Fallback already defined in D-10 (deferred split) |
| A3 | Android ignores the prop harmlessly | State of the Art | None; iOS-first |

Confirm A1 in the first task: tag a `Text`, run typecheck. If `tsc` rejects the prop on `Text`, put the tag on a wrapping accessible `View` instead.

## Open Questions (RESOLVED)

1. **Does `Text` accept `accessibilityLanguage` in types?** `Text.d.ts` extends accessibility props per RN conventions, not yet confirmed by tsc. Resolve with `npm run typecheck` in task 1.
   **RESOLVED:** typed on `AccessibilityPropsIOS` (`TextProps`/`ViewProps` extend it in RN 0.86.2); confirmed by typecheck in 43-02 Task 1.
2. **Real-device VoiceOver behaviour.** Cannot be automated; needs a physical iPhone with the Portuguese (Portugal) voice installed in Settings > Accessibility > Spoken Content > Voices, else the OS cannot switch language even if the tag works. Record the outcome in VERIFICATION.
   **RESOLVED:** deferred to the 43-03 Task 2 device checkpoint; A11Y-05 / D-14 permit documenting the limitation if VoiceOver ignores the tag.

## Environment Availability

| Dependency | Required By | Available | Notes |
|------------|------------|-----------|-------|
| Node 22.23.2 | tests/typecheck | shell reports v25 per STACK.md | Use nvm 22.23.2 |
| Physical iPhone with VoiceOver + pt-PT voice | A11Y-01/05 manual check | unknown | If unavailable, document limitation in VERIFICATION (allowed by A11Y-05) |
| iOS simulator | layout / Dynamic Type check | assumed via Xcode | Simulator VoiceOver speech is unreliable for language; use Accessibility Inspector for label/language |

## Validation Architecture

### Test Framework
| Property | Value |
|----------|-------|
| Framework | Jest via `jest-expo` ~57.0.2 (plain functions, no testing-library) |
| Config | `package.json` `"jest": { "preset": "jest-expo" }` |
| Quick run | `npx jest __tests__/quiz-blankLabels.test.ts __tests__/feedback-payload.test.ts` |
| Full suite | `npm test && npm run typecheck && npm run lint` |

### Phase Requirements to Test Map
| Req | Behaviour | Type | Command | Exists |
|-----|-----------|------|---------|--------|
| BLANK-01 | `buildHintLine`: grammar name for past tenses, none for present, omit `()` when translation empty | unit | `npx jest __tests__/quiz-blankLabels.test.ts` | Wave 0 |
| BLANK-01 | `BLANK_RUN` is 6 underscores, constant | unit | same | Wave 0 |
| BLANK-02 | answered label equals `composeSentence`; `sentenceParts` form is `correctAnswer` | unit | `npx jest __tests__/quiz-sentenceParts.test.ts __tests__/sentences-lookup.test.ts` | exists |
| BLANK-03 | exact 8-key set, no `questionType`, schema parses | unit | `npx jest __tests__/feedback-payload.test.ts` | extend |
| A11Y-01 | `buildBlankLabel`: contains "blank", no `_`, never contains the form, edge cases (empty before/after, spaces, accents byte-for-byte) | unit | quick run | Wave 0 |
| A11Y-05 | props present (typecheck passes); real-device voice | typecheck + manual | `npm run typecheck`; device checklist | manual-only (VoiceOver cannot be automated) |
| A11Y-04 (regression) | wrap at largest Dynamic Type, Next reachable | manual | simulator checklist | manual |

### Sampling Rate
- Per task commit: quick run + `npm run typecheck`
- Per wave merge: full suite + lint
- Phase gate: full suite green, then manual device checklist (VoiceOver blank read; pt-PT/en voices on sentence and translation; answer not spoken early; Dynamic Type max on small screen; reveal scroll shows verdict; Report a problem works on a blank question)

### Wave 0 Gaps
- [ ] `__tests__/quiz-blankLabels.test.ts` (new, covers BLANK-01, A11Y-01)
- [ ] key-set test case in `__tests__/feedback-payload.test.ts` (BLANK-03)
- [ ] a `BlankQuestion` fixture (reuse from `__tests__/quiz-engine-mix.test.ts` patterns)

## Security Domain

ASVS L1. Applicable: V5 Input Validation only in the sense that the payload schema is unchanged and sentence text is never sent (D-15). No auth, session, crypto, or new network surface. Threat: unintended data in `POST /feedback` (information disclosure of extra fields): mitigated by the exact key-set test. No new endpoints, no credentials.

## Project Constraints (from CLAUDE.md)
- Tokens only (`colors`, `spacing`, `radius`, `typography`); no inline hex/px; `StyleSheet.create` at module scope.
- No `console.*`; named exports in `src/`; default export only for `app/` screens; relative imports, no barrels, no extensions.
- Tests in `__tests__/`, one file per module, plain Jest, no `@testing-library/react-native`.
- `noUncheckedIndexedAccess`; React Compiler on (no ref `.current` in render).
- Do not change `POST /feedback` contract; never add `questionType`.
- Add `accessibilityRole`/`accessibilityLabel` on interactive controls.
- Work through a GSD workflow (this research is part of it); `app.json` slug/buildNumber must not be touched.
- Lint (`npm run lint`) and `npm run typecheck` must stay clean.

## Sources

### Primary (HIGH)
- Installed RN 0.86.2 source: `React/Fabric/Mounting/ComponentViews/Text/RCTParagraphComponentAccessibilityProvider.mm` (line 66-69), `React/Fabric/Mounting/ComponentViews/View/RCTViewComponentView.mm` (406-410), `Libraries/Components/View/ViewAccessibility.d.ts` (324-328), `Libraries/Text/Text.js` (restProps pass-through)
- Repo files: `src/components/ExamplePanel.tsx`, `src/quiz/sentenceParts.ts`, `src/quiz/announce.ts`, `src/quiz/types.ts`, `app/quiz.tsx`, `__tests__/feedback-payload.test.ts`

### Secondary / Tertiary
- None. Real VoiceOver output is not verified (device check required).

## Metadata
**Confidence:** Standard stack HIGH (no new deps); architecture HIGH; pitfalls MEDIUM-HIGH; VoiceOver runtime behaviour MEDIUM.
**Research date:** 2026-11-09. **Valid until:** 30 days.
