# Architecture: v1.2 Example Sentences + Fill-in-the-Blank (mobile)

**Domain:** Expo RN quiz app, subsequent milestone (front end only)
**Researched:** 2026-11-04
**Confidence:** HIGH on integration points (read engine.ts, types.ts, remote.ts, source.ts, useQuizStore.ts, quiz.tsx, explain.ts, scoring.ts, choiceStyle.ts, contract-fixture.test.ts, backend ARCHITECTURE.md D1/D2). MEDIUM on layout/UX choices (judgment, not verifiable from code). `src/quiz/share.ts` and `ReportFeedbackModal.tsx` were NOT opened; claims about them are inferred from ARCHITECTURE.md and flagged.

## Recommended Architecture

Everything rides the existing `learning` rail: optional top-level key on `GET /content/verbs` -> lenient parse in `remote.ts` -> carried in `ResolvedVerbs` -> snapshotted by `startQuiz` -> read by pure domain code and presentational components. `sentences` is `undefined` whenever content is local or the backend omits it, and every consumer must treat that as "feature off", never as an error.

```
GET /content/verbs  { verbs, learning?, sentences? }
        |
src/dataset/remote.ts  fetchRemoteVerbs() -> { verbs, learning, sentences }   (MODIFIED)
        |   parseSentences(payload.sentences)   <- src/sentences/schema.ts     (NEW, tolerant)
src/dataset/source.ts  ResolvedVerbs { verbs, source, learning, sentences }   (MODIFIED)
        |   local fallback => sentences: undefined
src/store/useQuizStore.ts  startQuiz: resolveVerbs() -> generate(options, undefined, verbs, sentences)
        |   snapshot `sentences` in state                                      (MODIFIED)
src/quiz/engine.ts  generate(): 5 blank + 5 standard, shuffled order          (MODIFIED)
        |   Question = StandardQuestion | BlankQuestion, both may carry `sentence`
app/quiz.tsx  prompt (heading OR blanked sentence) -> choices -> verdict ->
              ExamplePanel -> ExplanationPanel (wrong only) -> Next           (MODIFIED)
        uses src/components/ExampleSentence.tsx + ExamplePanel.tsx            (NEW)
```

### Component Boundaries

| Component | Status | Responsibility | Talks to |
|-----------|--------|----------------|----------|
| `src/sentences/types.ts` | NEW | `SentenceSlot {before, after, translation}`, `SentencesContent {version: 1, verbs: Record<string, Partial<Record<Tense, Partial<Record<Subject, SentenceSlot>>>>>}` | schema, engine, UI |
| `src/sentences/schema.ts` | NEW | Zod `SentenceSlotSchema` + `parseSentences(raw: unknown): SentencesContent \| undefined` (tolerant, never throws) | remote.ts |
| `src/sentences/lookup.ts` | NEW | Pure `getSentence(sentences, verb, tense, subject)` and `composeSentence(slot, form)` = `before + form + after`; `composeBlanked(slot)` | engine, UI, tests |
| `src/dataset/remote.ts` | MODIFIED | Return `sentences` alongside `learning` | schema |
| `src/dataset/source.ts` | MODIFIED | Add `sentences` to `ResolvedVerbs`; both `resolve()` and `refreshInBackground()` must pass it through (two places) | remote, store |
| `src/store/useQuizStore.ts` | MODIFIED | Add `sentences` state + initialState; pass to `generate`; snapshot with verbs/learning | engine |
| `src/quiz/types.ts` | MODIFIED | Question becomes a discriminated union | everything that reads Question |
| `src/quiz/engine.ts` | MODIFIED | Mix selection, blank distractor rules; new 4th param | sentences/lookup |
| `src/components/ExampleSentence.tsx` | NEW | Renders one sentence in `blank` or `completed` mode with nested-Text highlight | quiz.tsx |
| `src/components/ExamplePanel.tsx` | NEW | Labeled card: completed sentence + English translation (mirrors `ExplanationPanel`) | quiz.tsx |
| `app/quiz.tsx` | MODIFIED | Prompt switch by `questionType`, verdict line, panel ordering | store |
| `src/quiz/scoring.ts`, `choiceStyle.ts` | UNCHANGED | String equality on `correctAnswer` already works for both types | - |
| `src/feedback/*` | UNCHANGED | Contract fixed; same 8 fields | - |
| `__tests__/fixtures/content-verbs-v0.4.sample.json` | REPLACED (copy) | Byte-for-byte backend fixture | contract test |

### Data Flow

1. `prefetch()` -> `fetchRemoteVerbs()` -> `{verbs, learning, sentences}` (15s budget unchanged; payload roughly doubles to ~350-450 KB per backend D8, an estimate. Timeout headroom on cold mobile networks is a risk, see Pitfalls).
2. `startQuiz` snapshots `sentences` with `verbs`/`learning`, so a background refresh cannot change mix or text mid-session (FETCH-04 invariant extended).
3. `generate()` builds questions once at start; each Question carries its own `sentence` slot (resolved at generation), so `quiz.tsx` does not need to re-look-up and the Question is self-contained for rendering.
4. `quiz.tsx` renders from `question` only; `lockedChoice` toggles the post-answer region.

## Decisions

### A. Where sentences live: new `src/sentences/` domain, not `src/learning/`

`learning` is explanation templates keyed by mismatch category and consumed by `explain.ts`; `sentences` is per-slot example content consumed by the engine and UI. They have separate backend blocks, separate failure modes (backend D2: learning fails whole-block, sentences degrade per-slot), and separate consumers. Follow the per-domain layout convention: `types.ts` + `schema.ts` + one pure logic file. No cross-imports with `learning/`. `src/dataset/remote.ts` imports both (it already imports learning).

**Tolerant parse (differs from `LearningContentSchema` on purpose).** `LearningContentSchema.safeParse` on the whole block is all-or-nothing. The backend already drops invalid slots, but a mobile build must not lose 1,200 good sentences to one malformed slot from a future backend bug. `parseSentences`: gate `version === 1` and object shape (else `undefined`); then for each verb/tense/subject keep only slots passing `SentenceSlotSchema` (strings, `translation` min(1), not both before/after empty); prune empty tense/verb maps; return `undefined` if zero slots survive. Unknown tense/subject keys are dropped (use `TENSES`/`SUBJECTS` + `z.enum` cast pattern from `learning/schema.ts`). Never throws. Do NOT use strict objects (forward compat, backend D1 risk note).

### B. `ResolvedVerbs` and the store snapshot

Add `sentences: SentencesContent | undefined`. `source.ts` has two places that build a remote result (`resolve()` and `refreshInBackground()`); both destructure `{verbs, learning}` today and would silently drop `sentences`. Refactor both to spread the `fetchRemoteVerbs()` result: `{ ...remote, source: "remote" as const }`. Local fallback: `sentences: undefined`. Store: `sentences: undefined as SentencesContent | undefined` in `initialState`, set in `startQuiz` next to `learning`. Existing store/source tests that mock `fetchRemoteVerbs` returning `{verbs, learning}` stay valid because the field is optional-by-undefined (TypeScript: update mocks that are typed).

### C. Question shape: discriminated union with `questionType`

```ts
interface QuestionBase extends Triple {
  choices: string[];
  correctAnswer: string;
  sentence?: SentenceSlot;           // present when a slot exists, for ANY type
}
export interface StandardQuestion extends QuestionBase { questionType: "standard" }
export interface BlankQuestion extends QuestionBase {
  questionType: "fill_in_the_blank";
  sentence: SentenceSlot;            // required: eligibility guarantees it
}
export type Question = StandardQuestion | BlankQuestion;
```

Key points:
- `sentence` goes on BOTH types because feature 1 shows the example after every answered question, including standard ones.
- `questionType` required (not optional) so narrowing is exhaustive; cost is updating literal `Question` objects in tests (`quiz-engine`, `quiz-scoring`, `learning-explain`, store tests). Add a tiny `makeQuestion()` test helper rather than editing every literal. `buildQuestion` always sets it.
- `Triple`, `correctAnswer`, `choices` are unchanged, so `score()`, `resolveChoiceStyle`, `selectExplanation(verb, selected, question, learning)` (takes only tense/subject), `ReportFeedbackModal` props (verb/tense/subject/correctAnswer/selectedAnswer) and `buildFeedbackPayload` need zero changes. `/feedback` contract untouched. If product wants moderators to know the type, put it in the free-text `message` prefix, never a new field. (`share.ts` is score-based per ARCHITECTURE.md; verify when implementing.)
- `buildQuestion` signature gains an optional `sentence?: SentenceSlot` and `questionType` param with default `"standard"`; keeps old call sites compiling.

### D. `generate()` mix and eligibility

New signature (trailing params preserve the test seam): `generate(options, random = Math.random, verbs = localVerbs, sentences?: SentencesContent)`.

Algorithm:
1. Build `pool` exactly as today (verb mode + tenses filter). Total pool < 10 still throws `InsufficientVerbsError` (blank eligibility must never make a previously valid combo fail).
2. If `sentences` is undefined: run the legacy path unchanged (`sampleTriples` then `buildQuestion`, all `"standard"`) so the existing deterministic tests and RNG consumption order are preserved byte-for-byte.
3. Otherwise `blankPool = pool.filter(t => getSentence(sentences, t.verb, t.tense, t.subject))`. `blankCount = Math.min(5, blankPool.length)`. Pick `blankCount` via `shuffle(blankPool).slice(...)`; pick `10 - blankCount` standard triples from `pool` minus the chosen blank triples (no triple may appear twice). So fewer than 5 eligible blank slots -> fill with standard (spec-consistent; 0 eligible = the degraded all-standard quiz).
4. Build questions (blank ones with `questionType: "fill_in_the_blank"` and slot; standard ones with `questionType: "standard"` plus `sentence` if a slot exists), then `shuffle` the 10 for randomized order.
5. Export a pure helper `selectQuizTriples(pool, sentences, random)` returning `{triple, questionType}[]` for unit testing without building distractors.

Sampling-bias note: picking blanks first makes sentence-bearing verbs over-represented in the standard half only if the blank pool is tiny (pilot fixture). Acceptable; document it.

### E. Distractor rules for blanks

Reuse `pickDistractors` (same 3 tiers) rather than forking: it already excludes `correctAnswer` by string and dedupes via `Set`. Blank-specific constraints, implemented in a thin wrapper `pickBlankDistractors`:
- **Same-verb only where possible.** Tier 1 (other subjects, same tense) and tier 2 (same subject, other tense; preterite/imperfect pair first) give plausible in-sentence options and never leak a different lexeme. Tier 3 (cross-verb) is a last resort and for blanks should be skipped unless same-verb candidates < 3 (the 4x6 grid has up to 5 + 3 unique forms, so tier 3 is only reachable for heavily tied/irregular verbs). Keep it as fallback so the question is never short.
- **Drop strings equal to the correct form** (already done; assert in test for blanks, since a sentence's `before`/`after` cue makes a duplicate visibly wrong-ish and the key `choice === correctAnswer` scoring would mark both right).
- **Ties via `formIndex`:** string equality is the scoring rule, so a tied form (e.g. `falam` for voces and eles_elas, `falava` for eu and ele_ela) is the SAME choice, never two. The danger is a distractor that is *also a valid answer for this slot* under a different surface string. That cannot happen with identical strings, but it can when two different strings are both acceptable only if the dataset had synonyms (not the case today). Use `formIndex` defensively: reject a distractor `d` if `verb.formIndex?.[d]` contains `{tense, subject}` equal to the question slot. With string-distinct forms this is a no-op guard; it documents the invariant and protects future synonym data. Cheap, add a test with a synthetic verb.
- **Ambiguity from the backend:** the sentence should carry a pronoun/tense cue (backend anti-pattern note). Mobile cannot verify that; surface the tense and subject label above the blanked sentence as the cue regardless (keep `metaRow`), so an ambiguous sentence is still answerable.

### F. Shared Sentence component

`ExampleSentence({ slot, form, mode, highlightStyle? })`, `mode: "blank" | "completed"`.
- Blank: `<Text>{before}<Text style={styles.blank}>{"_____"}</Text>{after}</Text>` (fixed-width blank; set `accessibilityLabel` to `before + "blank" + after` so VoiceOver does not read underscores).
- Completed: `<Text>{before}<Text style={styles.form}>{form}</Text>{after}</Text>` where `form` style = `fontWeight` bold + `textDecorationLine: "underline"` (not color alone; color may be added from tokens but never as the only cue). Nested `Text` inherits parent font, wraps correctly in one paragraph, and keeps `before`/`after` spacing literal, which the join rule requires (spaces are inside `before`/`after`; do NOT trim, and do not normalize Unicode).
- Put `composeSentence`/`composeBlanked` in `src/sentences/lookup.ts` (pure) for string-level tests and for the accessibility label, since the repo has no RN renderer tests.
- Styles from `tokens.ts` only (`typography.body`, `typography.bodyStrong`); no hex literals. If a new token is needed (`colors.highlight`), update `tokens.test.ts` deliberately and re-run `validate-brand`.
- Because React Compiler is on: no ref reads in render; the component is stateless.
- `ExamplePanel({ slot, form })`: label "Example", `ExampleSentence` completed, English translation on its own line in a muted style. Mirror `ExplanationPanel`'s container tokens.

### G. `quiz.tsx` layout

Prompt region (by `question.questionType`):
- `standard`: unchanged (verb heading + meta row).
- `fill_in_the_blank`: blanked `ExampleSentence` as the prompt, with the infinitive, English meaning, tense and subject kept as a compact meta row beneath (needed cue). Do not show the translation before answering (it would reveal the verb's meaning more than the answer, but keep it hidden to preserve the post-answer reward; revisit with learners).

Post-answer region, strict order (matches the milestone: example before Continue):
1. Choices (existing correct/wrong coloring) - plus a **text verdict line** ("Correct" / "Not quite. Correct answer: X") so correctness is not color-only (current UI is color-only; this is an a11y improvement that the highlight requirement implies).
2. `ExamplePanel` (completed sentence with form highlighted + translation). Rendered when `lockedChoice !== null && question.sentence`. Absent sentence => skip silently.
3. `ExplanationPanel` (wrong answers only, unchanged logic via `selectExplanation`).
4. Next button, then feedback row.

Layout risk: Next is currently rendered always (opacity 0 until locked) so its slot is reserved, but two stacked panels can push it below the fold on small phones inside the ScrollView. Recommendation: move Next into a fixed footer outside the `ScrollView` (padding `insets.bottom`), or `scrollToEnd` after lock. Pick the footer; it is a small, testable change. Also keep `key={currentIndex}` semantic: no local state needed.

### H. Fixture and contract tests

- Source of truth is the backend `contracts/content-verbs-v0.4.sample.json`. Copy byte-for-byte as in Phase 17 (`cp ../portuguese-verb-backend/contracts/content-verbs-v0.4.sample.json __tests__/fixtures/` then `cmp` the two files; record the backend commit hash in the phase summary). Filename stays `v0.4` (backend D7 kept it through learning + formIndex). Do not hand-edit or reformat.
- Extend `__tests__/contract-fixture.test.ts` (the existing file; do not add a co-located one):
  - fixture `sentences.version === 1`; `parseSentences(fixture.sentences)` defined and keeps every slot (compare slot counts: tolerant parser must drop zero from a clean fixture).
  - every slot's verb exists in `fixture.verbs` and tense/subject are valid enum members.
  - `composeSentence(slot, conjugation)` is non-empty, has no `___`, and no double space.
  - `fetchRemoteVerbs` through the mocked-fetch path returns `sentences` defined.
  - `generate` over fixture verbs + sentences returns 10 questions, and when the fixture has >= 5 eligible slots under the chosen filters, exactly 5 blank; otherwise `eligible` blanks and the rest standard.
- Data-driven, not count-hardcoded: the backend ships a pilot (1-2 verbs) first, then a ratchet up to 1,200. Tests must pass at any batch size; never assert 1,200 on mobile. Re-copy the fixture at the end and re-run.
- New unit files, one per module: `sentences-schema.test.ts` (tolerance: bad slot dropped, siblings kept, wrong version -> undefined, unknown verb tolerated, non-object -> undefined), `sentences-lookup.test.ts`, extend `quiz-engine.test.ts` (5+5, <5 eligible fallback, 0 sentences legacy equivalence, no duplicate triples, order shuffled, blank distractors exclude correct, 4 unique choices, tie guard), `dataset-remote.test.ts` / `dataset-source.test.ts` (sentences pass-through for both resolve and background refresh; local has undefined), `useQuizStore.test.ts` (snapshot survives background refresh).

## Patterns to Follow

### Pattern: optional remote block degrades silently
`parseSentences` returns `undefined`; engine/UI treat `undefined` as feature-off. Mirrors `learning`.

### Pattern: pure selection with injected RNG
`selectQuizTriples(pool, sentences, random)` is deterministic under a test sequence, like `sampleTriples`.

### Pattern: resolve at generation, render from the Question
The Question carries `sentence`; the screen never touches the `sentences` map (keeps `quiz.tsx` thin, avoids mid-session lookup drift).

## Anti-Patterns to Avoid

- **Re-deriving the blank answer from sentence text.** The answer is always `verb.conjugations[tense][subject]`; never parse or store it in the sentence (matches backend rule).
- **Whole-block Zod `safeParse` for sentences.** One malformed slot would disable the feature for every user.
- **Forking the distractor algorithm.** Wrap `pickDistractors`; duplicated tiering will drift.
- **Trimming or normalizing `before`/`after`.** Spacing and punctuation are part of the join contract.
- **Adding `sentences` only in `resolve()`.** `refreshInBackground()` also builds a result and would drop it, so a launch on a cold backend would never get sentences after the retry.
- **Highlighting by color alone.** Bold + underline always.
- **Changing the `/feedback` payload** for question type.

## Scalability Considerations

| Concern | Now (50 verbs, up to 1,200 slots) | If verbs grow |
|---------|-----------------------------------|---------------|
| Parse cost | Tolerant per-slot parse of 1,200 slots, ms-level, once per fetch | Move to per-verb endpoint (backend decision) |
| Memory | `sentences` object held in module cache + store snapshot (same reference, no copy) | n/a |
| Payload / 15s timeout | ~2x body; gzip at Render edge unverified | Raise `TIMEOUT_MS` only if measured failures; keep `preflight` budget in sync |

## Suggested Build Order

1. **Data plumbing and contract (no UX change).** `src/sentences/{types,schema,lookup}.ts`; `remote.ts`, `source.ts` (both result sites), store snapshot; copy backend fixture; extend contract-fixture + schema + source + store tests. Deps: backend pilot fixture available. Ships invisibly; verifies the lenient-parse and strictness risk against the real payload.
2. **Engine + Question union.** `types.ts` union, `buildQuestion` changes, `generate` 5+5 with legacy path, blank distractor wrapper, `makeQuestion` test helper, all engine tests. Pure and fully Jest-testable. Deps: 1.
3. **Example panel after answers (Feature 1).** `ExampleSentence`, `ExamplePanel`, verdict line, fixed Next footer, quiz.tsx ordering; works on standard questions only if step 2's blank mix is gated off, or on both types once step 4 lands. Deps: 1 (types). Can start in parallel with 2 after types exist.
4. **Fill-in-the-blank prompt (Feature 2 UI).** quiz.tsx prompt switch by `questionType`, blank mode of `ExampleSentence`, accessibility labels. Deps: 2 and 3.
5. **Hardening and release.** Regression pass on feedback modal (blank question sends correct 8 fields), results/share, offline path (all-standard, no panel), tests for sparse sentences; real-device check on a small phone (fold/scroll, VoiceOver, dynamic type); re-copy the final fixture when the backend completes authoring; version bump, EAS build. Deps: 4 and backend final batch (not a blocker for merging earlier steps).

Order rationale: data first (cheapest, de-risks the contract), pure logic second (testable without a device), UI last (needs device verification). Feature 1 can ship before Feature 2 if needed.

## Research Flags

- Phase 1: confirm the live/pilot payload parses (strictness assumption in backend D1 concerns installed builds, not this new parser) and measure fetch time vs the 15s budget. Quick check, not deep research.
- Phase 3/4: needs on-device review (layout fold, VoiceOver reading of blank); no library research needed.
- Phase 2: standard patterns; low risk.

## Sources

- Repo files read: src/quiz/engine.ts, types.ts, scoring.ts, choiceStyle.ts; src/dataset/remote.ts, source.ts, types.ts; src/learning/schema.ts, explain.ts; src/store/useQuizStore.ts; app/quiz.tsx; __tests__/contract-fixture.test.ts; ../portuguese-verb-backend/.planning/research/ARCHITECTURE.md (D1, D2, D7, D8) - all HIGH
- Payload size and gzip figures are backend estimates - LOW until measured
