# Phase 43: Fill-in-the-Blank UI - Context

**Gathered:** 2026-11-09
**Status:** Ready for planning

<domain>
## Phase Boundary

The question block for `fill_in_the_blank` questions on the Quiz screen
(`app/quiz.tsx`):

- the "Complete the sentence" heading;
- the sentence with exactly one visible blank, which wraps on small screens;
- the hint line;
- the in-place transition to the completed sentence plus translation after
  answering;
- VoiceOver labels for the blank (A11Y-01);
- `pt-PT` / `en` language tagging on every Portuguese sentence and its
  translation (A11Y-05);
- Report a problem on blank questions (BLANK-03).

Requirements: BLANK-01, BLANK-02, BLANK-03, A11Y-01, A11Y-05.

Already shipped and reused unchanged: the Phase 42 verdict
(`FeedbackVerdict`), `ExplanationPanel`, the pinned Next footer, the reveal
scroll, choice accessibility, and the `buildAnnouncement` VoiceOver string.
Standard questions keep their current question block. The only change to
them is language tagging on their `ExamplePanel`.

</domain>

<decisions>
## Implementation Decisions

### Already locked by requirements and prior phases (not re-discussed)
- Heading text is "Complete the sentence". The hint format is `<infinitive> (<translation>) · <tense label> · <subject label>` (BLANK-01).
- The highlight is bold + underline, never colour alone. The form comes from `question.correctAnswer`, and `before`/`after` are rendered raw (Phase 42 EXMP-02, D-12).
- Translations never show before answering (EXMP-06).
- A blank question always carries `sentence: SentenceSlot` (Phase 41 D-13). Tied forms are eligible because the hint names the subject (Phase 41 D-09).
- Report a problem is hidden until answered, and Help us improve is always visible (Phase 42 D-04 / PFDBK-02).
- The `POST /feedback` payload has exactly 8 keys with no `questionType`, pinned by a key-set test (BLANK-03).

### Blank → completed handoff
- **D-01:** On blank questions, the question block itself turns into the completed sentence plus translation after answering. **The `ExamplePanel` is not rendered below the verdict on blank questions**, so the sentence never appears twice. This narrows Phase 42 D-14 ("panel for both question types") for blank questions only. Standard questions still get the `ExamplePanel`. The verdict and `ExplanationPanel` (wrong answers) still render in the measured reveal block under the choices, exactly as on standard questions.
- **D-02:** The blank always fills with the **correct form**, highlighted, even on a wrong pick. The wrong pick is already shown on its choice button (red) and stated by the verdict. There is no strikethrough or inline wrong form.
- **D-03:** The completed sentence stays in place in the question block **above the choices**. The choices don't move. The reveal scroll keeps targeting the verdict/explanation block.
- **D-04:** The "Complete the sentence" heading and the hint line **stay unchanged** after answering. Only the sentence content changes (blank → form), and the translation line appears under the sentence.
- **D-05:** The sentence sits in the **same `infoSoft` card before and after answering**, matching the `ExamplePanel` look (`infoSoft` background, 4pt `info` left border, `radius.control`, `spacing.md` padding). After answering, the card gains the highlighted form and the translation. Whether the card has the "Example" caption is Claude's discretion; it should probably be omitted, since the heading already labels the block.

### Blank visual & hint line
- **D-06:** The blank is a **fixed run of underscores** (around 6 `_`) rendered inline inside the nested `Text` (`before` + blank + `after`), so it wraps with the sentence at any Dynamic Type size. It is styled with a token colour (e.g. `info`). Do not use a `View` or pill, because it can't wrap inside RN `Text`.
- **D-07:** The blank has a **constant width** for every question. It never reflects the answer's length, which avoids a length hint between same-verb choices.
- **D-08:** The hint line **matches the standard meta row**, including the grammar name for the past tenses: `falar (to speak) · Completed past (Pretérito perfeito) · eu`. It reuses `tenseLabels`, `tenseGrammarNames` and `subjectLabels` from `src/quiz/labels.ts`. The translation comes from the snapshotted verb (`currentVerb?.translation`), as the meta row does today.
- **D-09:** The block order is: heading "Complete the sentence" in `typography.heading` (the slot where the verb heading sits on standard questions), then the sentence card, then the hint line in body text, then the choices.

### VoiceOver & language tags
- **D-10:** The unanswered sentence card is **one accessible element**. Its label comes from a pure, unit-tested helper and replaces the blank with the word "blank", e.g. `"Eu, blank, português."`. It carries `accessibilityLanguage="pt-PT"`. The underscores are never exposed, and the label never contains the answer before it is given. On the real-device check, the PT voice's pronunciation of "blank" may need checking. If it is unintelligible, the documented fallback is splitting into pt-PT before/after plus an `en` "blank". That fallback is a follow-up and not built by default.
- **D-11:** After answering, the card exposes the completed sentence as `pt-PT` and the translation as a separate `en` element. The label for the completed sentence comes from a pure helper (e.g. `composeSentence`).
- **D-12:** **Tag scope:** every Portuguese sentence and its translation. That means the blank card (before and after answering) **and** the standard-question `ExamplePanel` (sentence `pt-PT`, translation `en`). Choices, the verb heading and the infinitive in the hint are **not** tagged in this phase.
- **D-13:** The post-answer announcement is **`buildAnnouncement` unchanged** on blank questions, including the "Example: …" wording. There is no blank-specific branch.
- **D-14:** If the real-device VoiceOver check shows RN 0.86 ignores `accessibilityLanguage`, **keep the props, document the limitation** in the phase VERIFICATION and a code comment, and do not block the phase (A11Y-05 allows this).

### Report a problem on blanks
- **D-15:** A blank-question report is built **exactly like a standard one**: `buildFeedbackPayload` and `ReportFeedbackModal` are unchanged and receive the question's verb/tense/subject/correctAnswer/selectedAnswer. `message` is `"<Reason>: <free text>"` as today, with no blank marker and no sentence text. The backend can recover the shown sentence from verb → tense → subject.
- **D-16:** The reason picker keeps the **same 4 reasons**. No modal changes. Add a key-set test that pins the 8 keys for a payload built from a blank question.

### Claude's Discretion
- The exact underscore count (around 6) and the blank's token colour.
- Whether the card keeps the "Example" caption (probably not, see D-05).
- The component split. For example, a `BlankSentenceCard` presentational component under `src/components/` that takes `sentence`, `form`, `answered`, and pure label helpers in a plain `.ts` file (e.g. `src/quiz/blankLabels.ts`) with `__tests__/` coverage. It could reuse `sentenceParts` for the split.
- How `app/quiz.tsx` branches on `question.questionType`: the question block switches between standard and blank, and the reveal block omits `ExamplePanel` for blank.
- How the translation element is made separately focusable, given RN nested `Text` limits.

</decisions>

<canonical_refs>
## Canonical References

**Downstream agents MUST read these before planning or implementing.**

### Requirements & scope
- `.planning/REQUIREMENTS.md` §BLANK, §A11Y: BLANK-01..03, A11Y-01, A11Y-05.
- `.planning/ROADMAP.md` §"Phase 43": goal and the 4 success criteria, including the real-device VoiceOver check.
- `.planning/PROJECT.md` §"Current Milestone: v1.2": the `POST /feedback` payload is unchanged, and offline means standard-only.
- `CLAUDE.md` §"Key Domain Facts": the locked `POST /feedback` 8-key contract and enum literals.

### Prior phase contracts
- `.planning/phases/42-example-panel-shared-feedback-layout/42-CONTEXT.md`: the shared feedback layout, verdict, `ExamplePanel` card styling, reveal scroll, and the announcement (D-18). D-14 is narrowed by this phase's D-01.
- `.planning/phases/41-question-engine-mix/41-CONTEXT.md`: the `Question` union (`questionType`) and blank questions always having `sentence`.
- `.planning/phases/40-sentences-data-plumbing-contract/40-CONTEXT.md`: `SentenceSlot` (`before`, `after`, `translation`), where the displayed sentence is `before + form + after`.

### Code conventions
- `.planning/codebase/CONVENTIONS.md`: tokens only, `StyleSheet.create` at module scope, React Compiler rules, accessibility props, no `console.*`.
- `.planning/codebase/TESTING.md`: plain Jest unit tests in `__tests__/`, no `@testing-library/react-native`.

</canonical_refs>

<code_context>
## Existing Code Insights

### Reusable Assets
- `src/components/ExamplePanel.tsx`: the card styles to mirror for the blank card. It needs `accessibilityLanguage` added (D-12).
- `src/quiz/sentenceParts.ts`: the single owner of the `before`/`form`/`after` split, reusable for the blank (form → underscores) and completed views.
- `src/sentences/lookup.ts` `composeSentence`: the flat completed string for the post-answer label.
- `src/quiz/announce.ts` `buildAnnouncement`: reused unchanged (D-13).
- `src/quiz/labels.ts`: `tenseLabels`, `tenseGrammarNames`, `subjectLabels` for the hint line (D-08).
- `src/feedback/payload.ts` `buildFeedbackPayload`, `src/feedback/ReportFeedbackModal.tsx`: unchanged (D-15). `__tests__/feedback-payload.test.ts` is the home for the blank key-set test.

### Established Patterns
- `app/quiz.tsx`: the question block (`verbHeading` + `metaRow`), the choices, the measured reveal block (`FeedbackVerdict`, `ExamplePanel`, `ExplanationPanel`), the two-action row, and the pinned footer. The meta row already builds `translation · tense (grammar name) · subject`.
- Accessibility strings come from pure, framework-free helpers with unit tests (`announce.ts` precedent).

### Integration Points
- `app/quiz.tsx`: branch the question block on `question.questionType === "fill_in_the_blank"`, and omit `ExamplePanel` from the reveal block for blank questions.
- `src/components/ExamplePanel.tsx`: add `accessibilityLanguage` to the sentence (`pt-PT`) and translation (`en`).

</code_context>

<specifics>
## Specific Ideas

- Blank layout preview:
  ```
  Complete the sentence
  ┌│ Eu ______ português.
  └│
  falar (to speak) · Present · eu
  ```
- Unanswered VoiceOver label: "Eu, blank, português." (`pt-PT`).
- Hint with grammar name: "falar (to speak) · Completed past (Pretérito perfeito) · eu".

</specifics>

<deferred>
## Deferred Ideas

- Tagging choices, the verb heading and the hint infinitive as `pt-PT`. This was considered and is out of scope for this phase.
- A sentence-specific feedback reason ("Sentence is wrong"). It was rejected for now, because it changes the reason set.
- Split pt-PT/en VoiceOver elements for the blank. This is a fallback only if the device check shows "blank" is unintelligible in the PT voice (D-10).

</deferred>

---

*Phase: 43-fill-in-the-blank-ui*
*Context gathered: 2026-11-09*
