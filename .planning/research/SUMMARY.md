# Project Research Summary

**Project:** Lafa (mobile) — v1.2 Quiz Learning Improvements (example sentences + `fill_in_the_blank`)
**Scope:** Mobile front end only. Decided at kickoff: no bundled sentences (offline → standard-only quiz, no example panel); `POST /events` per-type scoring deferred (backlog 999.1); `POST /feedback` contract unchanged.
**Researched:** 2026-11-04
**Confidence:** MEDIUM-HIGH

## Executive Summary

v1.2 is a pure JS/TS change that follows the same path as `learning`: an optional
top-level `sentences` block on `GET /content/verbs` is parsed in
`src/dataset/remote.ts`, carried in `ResolvedVerbs`, snapshotted by `startQuiz`,
and consumed by pure domain code and presentational components. It needs zero new
dependencies, no native rebuild and no config-plugin changes: nested `<Text>` for
the highlight, Zod for the parse, and the existing injected `random` seam for the
5+5 mix. When `sentences` is `undefined` (local fallback, backend omission or parse
failure), the feature is off and the quiz must be byte-for-byte what ships today.

Recommended approach: a new `src/sentences/` domain (types, tolerant schema, pure
lookup and compose functions); `Question` becomes a discriminated union on
`questionType`; each question's `sentence` is resolved at generation time, so the
UI never reads the cache and a background refresh can't swap content mid-quiz; and
`app/quiz.tsx` gets one shared post-answer region (verdict line → example panel →
wrong-answer explanation → pinned Continue footer). The displayed correct form
always comes from `verb.conjugations[tense][subject]`, never from the sentence text.
That removes any Unicode-normalisation or highlight-position risk and leaves
scoring and `/feedback` untouched.

Key risks:
1. Ambiguous blanks: tied forms, dropped pronouns, tense ambiguity.
2. Sparse coverage breaking the mix or regressing `InsufficientVerbsError`.
3. The post-answer region overflowing small iPhones at large Dynamic Type sizes.
4. VoiceOver reading the blank as underscores, or using the wrong voice language.
5. Payload growth against the 15s fetch budget.

## Key Findings

### Stack
- No installs. Nested `<Text>` highlight: always bold + underline, with colour only as
  reinforcement. Never trim `before`/`after`. No `<View>` per segment.
- Zod 4: a `z.record` keyed by an enum requires every key. Use `z.partialRecord`, or
  string-keyed records with a per-leaf parse, and confirm with a unit test on 4.4.3.
- Zustand snapshots `sentences` alongside `verbs`/`learning`/`source`.
- `AccessibilityInfo.announceForAccessibility` for results. `accessibilityLanguage`
  (`pt-PT` for the sentence, `en` for the translation) is MEDIUM-LOW confidence and
  needs a device check.
- Do not add: storage, a second request, an HTML/markdown renderer, `.normalize()`,
  `toLowerCase()` matching, `@testing-library/react-native`, `expo-speech`.
- Leave font scaling on; use `minHeight` and never `height` or `numberOfLines`.

### Features
- **Table stakes:**
  - An example sentence and translation after every answer, highlighted by more than colour.
  - "Correct: X" on wrong answers.
  - One shared feedback layout.
  - 4-choice blanks.
  - A random 5+5 mix with equal scoring.
  - Silent standard-only degradation.
  - Per-slot degradation with no gap in the layout.
  - A text verdict plus `accessibilityRole`/`accessibilityState` on choices (feedback is colour-only today).
- **Cheap differentiators:**
  - Lenient validation per entry.
  - A VoiceOver result announcement.
  - Continue always reachable.
- **Anti-features:**
  - Translation shown before answering.
  - Bundled sentences.
  - A question-type selector.
  - Rewriting sentence text.
  - New `/feedback` fields.
  - Throwing or blocking when fewer than 5 blanks are possible.
- **Deferred:**
  - Sentence text in the feedback message.
  - Filling the blank in place.
  - `/events` per-type fields.

### Architecture
- New `src/sentences/{types,schema,lookup}.ts`. `parseSentences` is tolerant and never
  throws. Alongside it: `getSentence`, `composeSentence`, `composeBlanked`.
- `source.ts` builds remote results in TWO places, `resolve()` and
  `refreshInBackground()`. Both must pass `sentences` through. Missing the second one
  silently loses sentences after a cold-start retry.
- `Question = StandardQuestion | BlankQuestion`, discriminated on a required
  `questionType`, with `sentence` embedded on both. `Triple`, `choices` and
  `correctAnswer` are unchanged, so `score()`, `resolveChoiceStyle`,
  `selectExplanation`, `ReportFeedbackModal` and `buildFeedbackPayload` need no
  change. A `makeQuestion()` test helper absorbs the churn in literal question objects.
- `generate(options, random, verbs, sentences?)` takes `sentences` as a trailing
  parameter, preserving the test seam.
- New `ExampleSentence` (`blank` | `completed`) and `ExamplePanel` components, styled
  from tokens only. `tokens.test.ts` is updated deliberately.
- Post-answer order: choices → verdict line → ExamplePanel → ExplanationPanel (wrong
  answers only) → Continue.
- Fixture: copy the backend's `contracts/content-verbs-v0.4.sample.json`
  byte-for-byte, check it with `cmp`, and record the backend commit hash. Contract
  tests are data-driven and never assert 1,200 sentences.

### Pitfalls (top 5)
1. **Ambiguous blanks** (imperfect eu/ele, voces/eles_elas, nós present vs
   preterite, dropped pronouns). Prevent with same-verb-first distractors, a
   post-condition of 4 distinct choices, a visible cue line, and keeping Report.
   Sentence cues are part of the backend authoring contract.
2. **Answer leak.** Show the translation only after answering, for both types. Use a
   token-level check that `before`/`after` don't contain the correct form, and drop
   offending slots when deciding eligibility.
3. **Sparse-coverage regression.** Blanks are best-effort, there are no new errors,
   and `sentences` undefined reproduces today's output exactly (golden test).
4. **Mid-session swap.** Snapshot the sentences and embed each one in its `Question`.
   The panel never calls `resolveVerbs()`.
5. **Layout and a11y.** Continue pushed off-screen, the blank read as underscores,
   a colour-only highlight. Prevent with a pinned footer, pure `accessibilityLabel`
   helpers, and a device checklist.

Also add a payload key-set test that pins the eight locked `/feedback` keys, pin
the share output, and avoid running `safeParse` on the whole sentences block at once.

## Resolved Conflicts

1. **5+5 mix → blank-first selection.**
   - (a) Build the filtered pool as today and throw `InsufficientVerbsError` up
     front if `pool.length < 10`. Its semantics stay identical.
   - (b) If `sentences` is undefined, take the legacy path untouched (same
     `sampleTriples`, same RNG consumption). This gives the golden "identical to
     today" test.
   - (c) Otherwise, `blankPool` = pool triples with a valid sentence that pass
     eligibility: the leak check passes and 3 distinct same-verb-preferred
     distractors are available. `blankCount = min(5, blankPool.length)`. Draw
     those blanks, draw `10 - blankCount` standard triples from the rest (no
     duplicate triples), then shuffle the order.
   - Expose a pure `selectQuizTriples(pool, sentences, random)`.
   - "5 blanks" is a **target, not a guarantee**.
   - Optional: prefer at most one blank per verb.
2. **Hint line on blank questions: OPEN.** FEATURES says hide the subject label
   except for tied forms; PITFALLS says always keep verb · tense · subject; the PRD
   shows "falar · Present". Recommended default: always show infinitive + tense +
   subject in v1.2 and revisit after reviewing real sentences. Never show the
   translation in the question itself.
3. **Parse granularity → tolerant per slot.**
   - The envelope is strict (object, `version: 1`); each leaf is validated individually.
   - Failing leaves are dropped, unknown keys are ignored and extra fields are allowed.
   - If zero slots survive, the result is `undefined`.
   - Leaf rules: string fields, non-empty `translation`, `before` and `after` not both empty, and NFC text (non-NFC leaves are dropped, never changed).
   - This deliberately departs from `LearningContentSchema`'s all-or-nothing convention, so it must be documented in the schema file.
4. **Blank distractors → a dedicated, thin `pickBlankDistractors`.**
   - Order: same verb and tense with another subject first, then same verb in another tense (the preterite/imperfect pair first). A cross-verb distractor is never used: if one would be needed, the slot is ineligible.
   - It reuses the existing dedupe and exclusion helpers.
   - A `formIndex` guard rejects any distractor that also matches the target `{tense, subject}`.
   - Post-condition: 4 distinct strings including `correctAnswer`.
5. **Next button → pinned footer outside the ScrollView** with `insets.bottom`, and
   the revealed panel is scrolled into view from the event handler, never during
   render. **Renaming "Next" to "Continue" is OPEN.** It's recommended, but the
   store screenshots would need retaking.

Minor: use the discriminated union (not an optional `type` field); on wrong answers
the example panel comes first and the explanation second; no new feedback fields
(an optional `[fill-in-the-blank]` message prefix is deferred).

## Implications for Roadmap

Five phases: data first, then pure logic, then UI. Feature 1 can ship before Feature 2.

1. **Sentences data plumbing + contract (no UX change).**
   - `src/sentences/` (types, schema, lookup).
   - `remote.ts` returns `sentences`; `source.ts` passes it at both result sites; the store snapshots and resets it.
   - Copy the fixture.
   - Tests for the contract, schema, lookup, source and store.
   - Measure payload size and fetch time.
2. **Engine + Question union (pure, Jest-only).**
   - The union, `makeQuestion()`, `generate(..., sentences?)` with the legacy path, `selectQuizTriples`, eligibility checks and `pickBlankDistractors`.
   - Golden and property tests: undefined is identical to today; 0, 2 and many eligible slots; a pool under 10 still throws; no duplicate triples; score and share pinned.
3. **Example panel after every answer + shared feedback layout (Feature 1).**
   - `ExampleSentence`, `ExamplePanel`, the verdict line, panel order and the pinned footer.
   - The optional "Continue" rename.
   - Choice a11y, announcements and tokens.
4. **Fill-in-the-blank prompt (Feature 2 UI).**
   - A `questionType` switch in `quiz.tsx`.
   - Blank mode and the hint line (conflict 2).
   - Pure, unit-tested a11y label helpers and `accessibilityLanguage`.
5. **Hardening + release.**
   - Regression checks: feedback on blank questions plus the key-set test, results/share, offline, and sparse sentences.
   - Device matrix: small iPhone, largest accessibility text size, VoiceOver, Bold Text and Increase Contrast.
   - Re-copy the final fixture, bump the version, EAS build, and retake screenshots if the rename happened.

**Research flags:**
- Phase 1 needs verification against the live or pilot payload: parse, spacing contract, and size vs 15s.
- Phases 3 and 4 need on-device VoiceOver and layout checks.
- Phases 2 and 5 use standard patterns.

## Confidence Assessment

| Area | Confidence | Notes |
|---|---|---|
| Stack | MEDIUM-HIGH | The no-deps verdict is solid. RN a11y props and Zod 4 `partialRecord` are from training knowledge. |
| Features | MEDIUM | Codebase dependencies HIGH. Competitor behaviour LOW-MEDIUM; the PRD fixes the behaviour anyway. |
| Architecture | HIGH | Based on the actual integration files. `share.ts` and `ReportFeedbackModal.tsx` were inferred, not opened. |
| Pitfalls | MEDIUM-HIGH | Code-level HIGH; PT ambiguity MEDIUM; RN a11y MEDIUM-LOW; backend `/feedback` strictness LOW (avoided by sending nothing new). |

## Gaps to Address
- User decisions: the hint line (conflict 2) and the "Continue" rename (conflict 5).
- Spacing contract: whether `before` carries the trailing space and `after` the
  leading space or punctuation. Check against the first real payload.
- Backend authoring handoff (cross-repo):
  - explicit subject and time cues;
  - no blank at the start of a sentence;
  - no singular "você" as a subject cue;
  - the correct form never repeated in the sentence;
  - NFC text.
- Real payload size and time vs `TIMEOUT_MS` (backend estimate ~350-450 KB). Coordinate gzip/ETag with the backend rather than raising the timeout.
- VoiceOver: `accessibilityLanguage` on RN 0.86 `Text` and the pt-PT voice (device only).
- Confirm `src/quiz/share.ts` and `ReportFeedbackModal.tsx` are unchanged with mixed sessions.

## Sources
- Repo (HIGH): `src/quiz/*`, `src/dataset/*`, `src/learning/*`, `src/store/useQuizStore.ts`, `app/quiz.tsx`, `src/feedback/schema.ts`, `__tests__/contract-fixture.test.ts`, `.planning/codebase/*`, `.planning/PROJECT.md`.
- Backend research (MEDIUM-HIGH): `portuguese-verb-backend/.planning/research/{ARCHITECTURE,PITFALLS}.md`.
- RN/iOS a11y, Zod 4 semantics, competitor patterns: training knowledge (MEDIUM–LOW).
