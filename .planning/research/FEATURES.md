# Feature Landscape

**Domain:** Language-learning quiz feedback (example sentences, fill-in-the-blank multiple choice) for an A1-A2 European Portuguese verb app
**Milestone:** v1.2 Quiz Learning Improvements (mobile front end only)
**Researched:** 2026-11-04
**Confidence:** MEDIUM overall. Competitor behaviour (Duolingo, Babbel, Conjuguemos, Memrise, Busuu) comes from established product patterns in training knowledge and was not re-verified against live apps this session, so treat it as LOW-MEDIUM. Codebase dependencies were verified by reading `app/quiz.tsx`, `src/quiz/engine.ts` and PROJECT.md (HIGH).

## How competitors behave (pattern summary)

| App | Fill-in-blank form | Post-answer feedback | Takeaway for Lafa |
|-----|--------------------|----------------------|-------------------|
| Duolingo | "Complete the sentence": sentence with a gap plus tappable options. Chosen option drops into the gap. | Persistent bottom banner (green/red) with "Correct solution", an optional tap-for-translation, and a Continue button. Check is a separate step. | Banner plus one primary Continue is the expected rhythm. The completed sentence is the reinforcement. |
| Babbel | Gap-fill, mostly typed, with a multiple-choice variant. Sentence is always a full, natural dialogue line. | Full sentence shown filled, with the translation. Wrong answers show the correct form in place. | Full sentence plus translation after the answer. Context carries the learning. |
| Conjuguemos | Typed conjugation drills, with pronoun and infinitive as the prompt. | Immediate correct/incorrect, correct form shown. Little sentence context. | Pure drill. Lafa's example sentence is the differentiator over this. |
| Memrise | Multiple choice and type-in; native-speaker clip and example. | Shows the word in an example with translation after the answer. | Translation and example after the answer, not before. |
| Busuu | Gap-fill multiple choice and typed. | Correct sentence shown, red/green state, short grammar tip link. | Short tip next to the sentence, which mirrors the existing `ExplanationPanel`. |

Common ground (MEDIUM): the translation is withheld until after the answer, the correct sentence appears whether or not the learner was right, and one clear Continue action ends the question. Duolingo and Busuu keep the correction and the tip visually separate. None of them put the tip above the corrected sentence.

## Table Stakes

| Feature | Why Expected | Complexity | Notes / Dependencies |
|---------|--------------|------------|----------------------|
| Example sentence after every answer (correct and wrong), PT-PT, English translation under it | Core of the milestone. Every competitor shows the answered sentence. | Med | Needs `sentences` parsed, Zod-validated and snapshotted at `startQuiz` (same path as `learning` in `src/dataset/remote.ts` and `useQuizStore`). Rendering gate is `lockedChoice !== null`, as the Next button already is. |
| Correct form highlighted in the sentence, not by color alone | Accessibility, and explicit in the PRD. | Low | Combine bold, underline and background tint (`colors.success` soft), and expose it in the accessibility label. Sentence = `before + form + after`. |
| On wrong answer, the correct conjugation stated explicitly | Duolingo "Correct solution" pattern. | Low | A "Correct: falo" line inside the same panel. The highlighted form in the sentence is not enough for a quick scan. |
| Shared feedback layout for both question types | Avoids two divergent post-answer UIs. | Med | Extract from `app/quiz.tsx`: result state, sentence panel, optional `ExplanationPanel`, Continue. |
| `fill_in_the_blank` question: sentence with a visible blank, verb infinitive plus tense label as the hint, 4 choices, 1 correct | The feature itself. | Med | Add a `kind` discriminator to `Question` in `src/quiz/types.ts`. Reuse `pickDistractors` (it already returns same-verb distractors, deduped and with the correct answer excluded). |
| After answering a blank: the blank is replaced by the form (highlighted), translation shown, correct/incorrect state, Continue | Standard (Duolingo/Babbel). | Low | Same sentence component in "completed" mode. |
| 5 standard + 5 blank, order randomised, same filters, equal scoring | PRD. | Med | Change in `generate()` in `src/quiz/engine.ts`. `score()` is unchanged because it only compares answers to `correctAnswer`. |
| Missing or offline sentences: standard-only quiz and no example panel, silently | Decided at kickoff, and consistent with `learning` fail-closed. | Low | `sentences` undefined means 10 standard questions. No new error UI. |
| Per-slot graceful degradation: a standard question whose triple has no sentence shows no panel and leaves no layout hole | Partial coverage is realistic. | Low | Fail closed in the resolver, like `selectExplanation`. |
| Blank usable with Dynamic Type and VoiceOver, wrapping on small iPhones | PRD. | Med | See Accessibility below. |
| Choices keep a 44pt minimum and gain `accessibilityRole="button"` plus a label | CONVENTIONS.md asks for it. Choices currently have none. | Low | Applies to both types. |

## Differentiators

| Feature | Value Proposition | Complexity | Notes |
|---------|-------------------|------------|-------|
| Per-entry lenient sentence validation (drop a bad entry, keep the rest) | One malformed sentence out of 1,200 does not disable the whole feature. | Low-Med | This departs from the whole-block fail-closed convention for `learning`. Recommend: validate the block envelope strictly (`version: 1`), validate entries individually, and drop failures. Decide in the requirements step. |
| Blank filled in place on tap (the chosen option appears in the gap before it is locked) | Duolingo-like feel. | Low | Not needed, because the selection locks immediately. Only do it if the sentence component is reused anyway. |
| Include the sentence in the "Report a problem" message text | Lets the backend author trace a bad sentence. The locked payload has no `sentence` field, but `message` is free text. | Low | Must not change the locked `POST /feedback` enums or fields. Defer unless it is cheap. |
| Auto-scroll to Continue after answering | The sentence panel plus `ExplanationPanel` pushes Continue below the fold on small iPhones. | Low-Med | Otherwise pin Continue as a footer. |
| VoiceOver announcement of the result ("Correct" or "Incorrect, the answer is falo") | Color-independent feedback. | Low | `AccessibilityInfo.announceForAccessibility`. |

## Anti-Features

| Anti-Feature | Why Avoid | What to Do Instead |
|--------------|-----------|--------------------|
| Showing the English translation before answering | It leaks the tense and subject cue and removes the challenge. Competitors reveal it only on tap or after the answer. | Show it after the answer only. |
| Bundling local sentence copies for offline | Rejected at kickoff, and it adds dataset maintenance. | Standard-only fallback. |
| Question-type selector on Setup | Out of scope. | Fixed 5+5 mix. |
| Mobile rewriting sentence text (capitalising, trimming, normalising Unicode) | CONVENTIONS says accented and tied forms stay byte-for-byte. | Render `before + form + after` exactly. Sentence-initial blanks are a backend authoring concern (see edge cases). |
| Adding `kind` or sentence fields to the `POST /feedback` payload | The contract is locked cross-repo. | Leave it unchanged. |
| Free-text answers, audio, AI explanations, difficulty levels, spaced repetition | Out of scope. | Defer. |
| Throwing or blocking when fewer than 5 blank slots exist | Violates the core value (the quiz must never be blocked). | Degrade to fewer blanks (see below). |

## Edge Cases and Recommended Behaviour

### 1. Fewer than 5 eligible blank slots
- Eligible blank slot = a triple (verb, tense, subject) from the filtered pool that has a valid sentence AND can yield 3 distinct distractors.
- Recommended algorithm: build the filtered pool as today, split it into sentence-eligible and rest. Pick `blankCount = min(5, eligibleCount)` blank triples from the eligible set, fill the remaining slots with standard triples from the full pool excluding already-chosen triples, then shuffle the type order.
- Only the existing `InsufficientVerbsError` (pool < 10) may throw. Do not add a new error for blanks.
- 0 eligible blanks makes a standard-only quiz, which is identical to the offline path. Do not tell the learner.
- Realistic cause is low. The backend aims for 1,200 sentences (50 verbs × 4 tenses × 6 subjects), so shortfall happens only when entries are dropped or the backend is partial. The code must still be correct, and the test must cover 0, 3 and 5+ eligible with an injected `random`.
- Do not sample the 10 triples first and then convert any with sentences. That makes the blank count binomial and often under 5 even with full coverage.
- Keep determinism: `generate(options, random, verbs, sentences?)` follows the existing trailing-parameter seam.

### 2. ExplanationPanel and the example panel together (wrong answers)
- Order recommended: choice list (locked colors) → result line → example sentence panel (highlighted form, "Correct: X", translation) → `ExplanationPanel` (the "why you were wrong" text) → Continue. Rationale: the sentence reinforces the correct answer first, and the explanation diagnoses the mistake after. This matches the banner-then-tip pattern. The alternative (explanation first) is acceptable. Pick one and keep it for both question types.
- Correct answers: sentence panel only. `ExplanationPanel` stays wrong-only and fail-closed, so a missing `learning` block still leaves the sentence visible.
- Visually distinguish them (the explanation uses the existing panel style, the sentence uses a larger type size with the highlight). Do not merge them into one block, because they come from different fail-closed sources.
- Height: both together plus 4 choices will not fit on small iPhones. The screen is already a `ScrollView`, so make sure Continue stays reachable (auto-scroll or a pinned footer).
- Layout stability: the existing `Next` button uses an opacity-hidden placeholder, which reserves space. New panels appear after lock and shift content, so reserve or scroll on purpose rather than letting the choices jump while the learner's finger is on them.
- Label change: the PRD says "Continue" where the code says "Next". Renaming touches screenshots in `store/`. It is cosmetic, so call it out in the requirements.

### 3. Subject pronoun: visible in the sentence vs dropped (PT-PT)
- PT-PT normally drops subject pronouns, but this app's forms are bare ("falo") and its quiz teaches subject-to-form mapping at A1-A2. The PRD example ("Eu ___ português") keeps the pronoun, which is correct for beginners.
- Recommended rule (backend authoring contract, mobile just renders): blank sentences must contain an explicit subject cue (pronoun or noun phrase) so the answer is unambiguous. The mobile app must not show the existing `subjectLabels` row for blanks, since that would double-give the subject. Exception below.
- Ambiguous pairs where the bare form is identical across cells: imperfect eu/ele ("falava"), present vs preterite nós for -ar verbs ("falamos"/"falámos" differ only by accent in PT-PT), and ele_ela vs voces in some tenses. These are only safe if the sentence carries the subject (and a time cue for present vs preterite). Flag as a handoff requirement for the backend sentence author. A mobile-side safety net is cheap: if the target form is tied across subjects within the tense (detectable via `formIndex` or direct comparison of `conjugations[tense]`), still show the subject label in the hint line.
- `ele_ela` and `voces` sentences with a named subject ("A Ana ___ ...") are fine and arguably better than the pronoun.
- Sentence-initial blank (`before` empty) means the form would need a capital letter in display, and mobile must not transform it. Ask the backend to avoid sentence-initial blanks or to author the capitalisation in the data. Needs a contract note.

### 4. Identical strings across subjects/tenses in distractors
- Existing `pickDistractors` already de-duplicates same-verb candidates with a `Set` and excludes `correctAnswer`, so choices are 4 unique strings. Reuse it for blanks without change.
- Imperfect -ar/-er/-ir: eu and ele collapse, leaving 4 distinct same-tense forms, so correct plus 3 same-tense distractors still just works. Check irregular verbs with more collapses (e.g. `ser`/`ir` preterite share forms across verbs, which only matters for tier-3 cross-verb fallback). Tier 3 already excludes strings equal to the answer.
- The blank-specific risk differs from the standard-question risk. A distractor string can be wrong for the cell but grammatically valid in the sentence, for example another subject's form that happens to equal the answer after the sentence's own subject. By string equality that is already excluded. The residual risk is a distractor that is valid in a different cell whose cues the sentence also satisfies (a tense with no time cue). That is an authoring issue, not a runtime one.
- For blanks, prefer tiers 1 and 2 (same verb) as the PRD says. Treat tier 3 (cross-verb) as acceptable only when tiers 1 and 2 cannot supply 3. In that case consider marking the slot ineligible and falling back to a standard question. Because tier 2 can supply 3 other-tense forms for any verb, this should be rare.
- After a wrong blank answer, `selectExplanation(currentVerb, lockedChoice, question, learning)` should keep working if `Question` for blanks still carries `verb`, `tense`, `subject`, `correctAnswer`. Keep those fields on both kinds.

### 5. Accessibility of the blank
- A run of underscores is read by VoiceOver as "underscore underscore...". Do not rely on it. Set `accessibilityLabel` on the sentence container: "Eu, blank, português todos os dias". After the answer: "Eu falo português todos os dias", with the highlight stated ("falo" is the correct form).
- Nested `<Text>` runs cannot carry separate accessibility labels, so the label belongs on the parent.
- The blank visual: a fixed minimum-width underlined gap, not underscores, sized relative to font scale. It must wrap, with no fixed heights. Allow `allowFontScaling` (the default) and test at the largest accessibility text size.
- Highlight beyond color: bold weight plus underline plus tint. Correct/incorrect states on the choices should also carry an icon or text, since the choice color alone fails the color-independence criterion. The existing choice states use color only (`resolveChoiceStyle`). Include the result line text ("Correct" or "Incorrect") to cover it.
- Announce the result with `AccessibilityInfo.announceForAccessibility` and move VoiceOver focus to the feedback panel. iOS has no `accessibilityLiveRegion`.
- Choices need `accessibilityRole="button"` and `accessibilityState={{ disabled: lockedChoice !== null }}`.
- Touch targets stay at 44pt or more. Respect the safe area.

## Feature Dependencies

```
sentences parse + Zod + store snapshot  -> example panel (both types)
sentences parse + Zod + store snapshot  -> fill_in_the_blank eligibility
Question.kind discriminator (types.ts)  -> engine mix (5+5) -> quiz.tsx branching
SentenceView component (blank | completed) -> shared feedback layout
shared feedback layout                  -> ExplanationPanel coexistence, Continue, scroll behaviour
pickDistractors (unchanged)             -> blank choices
backend sentence authoring (subject cue, time cue, no sentence-initial blank) -> unambiguous blanks
```

Existing code touched: `src/quiz/types.ts` (Question), `src/quiz/engine.ts` (generate), `src/store/useQuizStore.ts` (snapshot `sentences`), `src/dataset/remote.ts` and `src/dataset/source.ts` (parse and carry `sentences`; local result has none), `app/quiz.tsx` (render branch, feedback layout), `src/learning/explain.ts` (must still accept blank questions), `app/results.tsx` (no change expected). `src/feedback/` payload unchanged.

## MVP Recommendation

Prioritise, in dependency order:
1. `sentences` schema, parsing, store snapshot, fail-closed (plus the decision on per-entry leniency).
2. `SentenceView` plus the shared feedback layout, and the example panel on standard questions (delivers feature 1 on its own).
3. `fill_in_the_blank` type, the engine's 5+5 selection with graceful shortfall, and quiz branching.
4. Accessibility pass (labels, announce, Dynamic Type) and the layout/scroll fix for small iPhones.

Defer: sentence text in the feedback `message`, in-place blank filling, any `/events` score-by-type fields (backlog 999.1).

## Gaps and Open Questions for Requirements

- Order of `ExplanationPanel` vs the sentence panel on wrong answers (recommendation above, needs a call).
- Whether to rename "Next" to "Continue" (touches store screenshots).
- Whether sentences are validated per entry or per block.
- Backend authoring contract for subject cues, time cues and sentence-initial blanks (cross-repo handoff).
- Competitor behaviour was not re-verified against live apps. Validate the banner and translation timing against current Duolingo/Babbel builds only if the team wants parity, since the PRD already fixes the behaviour.

## Sources

- `/Users/avi/portuguese-verb/portuguese-verb-mobile/.planning/PROJECT.md` (HIGH, project requirements and decisions)
- `/Users/avi/portuguese-verb/portuguese-verb-mobile/app/quiz.tsx` and `src/quiz/engine.ts` (HIGH, current behaviour)
- Duolingo, Babbel, Conjuguemos, Memrise and Busuu product behaviour (LOW-MEDIUM, training knowledge, not re-verified)
- React Native accessibility behaviour for nested Text and `announceForAccessibility` (MEDIUM, from established RN docs knowledge, not re-fetched this session)
