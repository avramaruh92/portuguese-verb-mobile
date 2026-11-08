# Phase 42: Example Panel & Shared Feedback Layout - Context

**Gathered:** 2026-11-08
**Status:** Ready for planning

<domain>
## Phase Boundary

The post-answer feedback layout on the Quiz screen (`app/quiz.tsx`), shared by
both question types:

- a text verdict;
- an example panel: the PT-PT sentence with the correct form highlighted, plus
  the English translation;
- the existing `ExplanationPanel` on wrong answers (when available);
- a pinned footer holding "Next";
- answer-choice accessibility (role, label, state), a VoiceOver announcement
  after answering, and Dynamic Type wrapping.

Requirements: EXMP-01..07, A11Y-02, A11Y-03, A11Y-04.

Out of scope (Phase 43): rendering the blank question itself ("Complete the
sentence" heading, visible blank, hint line), VoiceOver blank labels
(A11Y-01), `accessibilityLanguage` tagging (A11Y-05), and Report a problem on
blank questions (BLANK-03). Until Phase 43 ships, blank questions still render
the current question block, but they get the Phase 42 feedback layout after
answering.

</domain>

<decisions>
## Implementation Decisions

### Already locked by requirements (not re-discussed)
- Order on a wrong answer: verdict → example panel → `ExplanationPanel`. On a correct answer: verdict → example panel (EXMP-03).
- The correct form is highlighted by bold + underline, never by colour alone. The verdict is text plus the success/error token (EXMP-01, EXMP-04).
- The highlighted form comes from the dataset's `conjugations[tense][subject]` (equal to `question.correctAnswer`), never from sentence text. `before`/`after` are rendered untrimmed and unnormalised (EXMP-02).
- Translations never appear before answering (EXMP-06).
- "Next" keeps its label and sits in a pinned footer outside the scroll area with safe-area padding. The scroll-into-view runs from the event handler, not during render (EXMP-05).
- `announceForAccessibility` is called from the event handler (A11Y-03).

### Footer
- **D-01:** The footer is always present and holds only "Next". Before answering, Next is visibly disabled (greyed, non-interactive) and exposes the disabled state to VoiceOver ("dimmed"). It replaces today's opacity-0 / `pointerEvents` trick, and nothing shifts when the learner answers.
- **D-02:** The footer button is the same primary 44pt button, full width inside the footer's horizontal padding. The footer has a `background` colour fill and a thin top divider, so content scrolling under it reads as separate. Bottom padding comes from `useSafeAreaInsets()` and is never hard-coded.
- **D-03:** "Report a problem" and "Help us improve" stay as the existing two-action row at the end of the scroll content, below the panels. They do not move into the footer.
- **D-04:** The v0.4 divergent gating stays unchanged (PFDBK-02): Report a problem is hidden until answered, and Help us improve is always visible.

### Verdict
- **D-05:** The verdict sits directly under the choices and above the example panel. The choices don't move when the verdict appears.
- **D-06:** On a wrong answer, two lines: "Incorrect" as a bold heading in `colors.error`, then a body line "The answer is **{correctAnswer}**" with the form in bold.
- **D-07:** On a correct answer, "Correct!" as a bold heading in `colors.success`. The form is not repeated, because the example panel already highlights it.
- **D-08:** Text only, no ✓/✕ icon or glyph.
- **D-09:** The verdict shows on every answered question, including ones without a sentence (offline fallback or no slot). EXMP-07 ("no example panel, no empty gap, layout matches today's") is read as applying to the example-panel slot: a sentence-less question shows today's layout plus the verdict, with no panel and no blank space where the panel would be.

### Example panel
- **D-10:** A card using the existing `infoSoft` background (with `info` for accents), with the same radius and padding conventions as `ExplanationPanel`. This makes it visually distinct from the grey `ExplanationPanel` stacked below it.
- **D-11:** A small caption-sized label "Example" above the sentence.
- **D-12:** The sentence is rendered as `before` + highlighted form + `after` in nested `Text`, so it wraps as one paragraph. The form is bold + underlined.
- **D-13:** The translation goes below the sentence in `textSecondary`, body size, regular weight (not italic, not caption).
- **D-14:** The panel renders only after answering and only when `question.sentence` is defined, for both question types.

### Reveal & scroll
- **D-15:** After answering, scroll just enough to bring the verdict and as much of the example panel as fits into view above the footer. Don't scroll if it already fits. Don't pin the verdict to the top or force-scroll to the end, so the learner keeps context of the choices.
- **D-16:** The scroll is animated normally and instant when iOS Reduce Motion is on (`AccessibilityInfo.isReduceMotionEnabled`).
- **D-17:** No entry animation on the panels. They appear immediately, as `ExplanationPanel` does today.
- **D-18:** One VoiceOver announcement after answering, combining verdict, form and sentence:
  - wrong: "Incorrect. The answer is falo. Example: Eu falo português. I speak Portuguese."
  - correct: "Correct! falo. Example: …"
  - The correct form is always spoken, even on a correct answer (A11Y-03 requires it), although the visual correct verdict omits it (D-07).
  - Without a sentence, the "Example: …" part is omitted.
  - The announcement string comes from a pure, unit-tested helper, following the framework-free testing convention.

### Claude's Discretion
- Exact spacing between verdict, panel and explanation, and the divider colour or weight (from existing tokens; add a token only if needed, and update `tokens.test.ts` deliberately).
- The disabled Next visual (e.g. reduced opacity vs a muted token), provided it stays legible and exposes `accessibilityState={{ disabled: true }}`.
- Choice accessibility labels and states (A11Y-02): role `button`, label = the choice text, and selected/disabled after locking. The exact wording of any result hint on the choice is open.
- How "fits in view" is measured (e.g. `onLayout` of the verdict/panel against the scroll viewport minus footer height).
- Component split: new presentational components under `src/components/` (e.g. a verdict and an example panel). Pure helpers (announcement text, sentence parts) go in plain `.ts` files with `__tests__/` coverage.

</decisions>

<canonical_refs>
## Canonical References

**Downstream agents MUST read these before planning or implementing.**

### Requirements & scope
- `.planning/REQUIREMENTS.md` §EXMP, §A11Y: EXMP-01..07 and A11Y-02..04 for this phase; A11Y-01/05 and BLANK-* are Phase 43.
- `.planning/ROADMAP.md` §"Phase 42": goal and the 5 success criteria.
- `.planning/PROJECT.md` §"Current Milestone: v1.2": offline/no-sentences degradation and the unchanged surfaces; PFDBK-02 two-action row gating.

### Prior phase contracts
- `.planning/phases/41-question-engine-mix/41-CONTEXT.md`: the `Question` union (`questionType`, required `sentence` key) and the per-question embedded sentence.
- `.planning/phases/40-sentences-data-plumbing-contract/40-CONTEXT.md`: `SentenceSlot` shape (`before`, `after`, `translation`), and that the displayed sentence = `before + form + after`.

### Code conventions
- `.planning/codebase/CONVENTIONS.md`: tokens only (no inline hex/sizes), `StyleSheet.create` at module scope, React Compiler (no ref `.current` reads during render), accessibility props on `Pressable`, no `console.*`.
- `.planning/codebase/TESTING.md`: plain Jest unit tests in `__tests__/`, no `@testing-library/react-native`.

</canonical_refs>

<code_context>
## Existing Code Insights

### Reusable Assets
- `src/components/ExplanationPanel.tsx`: the card pattern (surface, `radius.control`, `spacing.md` padding) for the example panel to mirror in `infoSoft`.
- `src/sentences/lookup.ts`: `composeSentence(slot, conjugated)` builds the flat string (useful for the announcement). `getSentence` is not needed in the UI, since the question carries `sentence`.
- `src/quiz/choiceStyle.ts`: `resolveChoiceStyle`, which already colours correct/wrong choices after locking. It stays as is.
- `src/theme/tokens.ts`: `success`, `error`, `info`, `infoSoft`, `textSecondary`, `typography.caption/body/bodyStrong/heading`.

### Established Patterns
- `app/quiz.tsx`: everything, including Next and the two-action row, is inside one `ScrollView` with `paddingBottom: insets.bottom`. Next is hidden with opacity 0 and `pointerEvents`, which this phase replaces.
- The quiz screen reads `useQuizStore.getState()` after a store action (`handleAdvance`). `selectAnswer(choice)` is the event handler to hook the announcement and the scroll into.
- `explanation` is derived in render from `lockedChoice` + `selectExplanation`.

### Integration Points
- `app/quiz.tsx`: restructure into a `ScrollView` (question, choices, verdict, example panel, explanation, two-action row, modals) plus a pinned footer `View` (Next) outside it.
- The `Question` type from `src/quiz/types.ts`: `question.sentence` (`SentenceSlot | undefined` on standard, always defined on blank) and `question.correctAnswer`.

</code_context>

<specifics>
## Specific Ideas

- Announcement example (wrong): "Incorrect. The answer is falo. Example: Eu falo português. I speak Portuguese."
- Wrong verdict copy: "Incorrect" / "The answer is **falo**". Correct verdict copy: "Correct!".
- The panel caption reads "Example".

</specifics>

<deferred>
## Deferred Ideas

None. The discussion stayed within phase scope.

</deferred>

---

*Phase: 42-example-panel-shared-feedback-layout*
*Context gathered: 2026-11-08*
