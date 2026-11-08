# Phase 41: Question Engine & Mix - Context

**Gathered:** 2026-11-08
**Status:** Ready for planning

<domain>
## Phase Boundary

This phase changes pure quiz generation only. `generate()` produces a 10-question
quiz that mixes up to 5 `fill_in_the_blank` questions with standard questions
when sentences exist, and its output is unchanged when they don't. Every question
embeds its own sentence, or `undefined`. Score, share and Results are pinned
unchanged.

In scope: QMIX-01..06 and the embedding half of SENT-03 (roadmap Phase 41
criterion 6). That covers the `Question` discriminated union, the selection logic
(`selectQuizTriples`), blank eligibility (leak check, distractor availability),
`pickBlankDistractors`, threading `sentences` from the `startQuiz` snapshot into
`generate()`, and golden/property tests.

Out of scope: all UI, including rendering the blank, the example panel, the hint
line, the Next footer and accessibility (Phases 42–43). Also out: feedback payload
changes (none are allowed) and bundled offline sentences.

`app/quiz.tsx` must still compile and behave as today with the new union type.
Narrowing or ignoring `questionType` there is fine; blank-specific rendering
comes in Phase 43.

</domain>

<decisions>
## Implementation Decisions

### Mix selection and degradation
- **D-01:** Build the filtered pool as today and throw `InsufficientVerbsError` up front when `pool.length < 10`. The semantics are unchanged.
- **D-02:** **Legacy path for zero blanks.** If `sentences` is undefined, **or** sentences exist but no triple in the filtered pool is blank-eligible, run exactly today's `sampleTriples` + `buildQuestion` with identical RNG consumption. Then attach sentences to the standard questions; this does not consume RNG. The golden test covers both cases: undefined sentences, and sentences with zero eligible slots.
- **D-03:** When at least 1 slot is eligible: `blankCount = min(5, eligible)`. It is **always 5** when 5 or more are eligible (no randomised count). Draw the blanks, then draw `10 - blankCount` standard triples from the rest of the pool (no duplicate triples), then shuffle.
- **D-04:** **Order is a plain shuffle** of all 10 with the injected RNG. Blanks may land back-to-back, and there is no spread or alternation constraint.

### Verb spread (QMIX-05)
- **D-05:** **Distinct verbs first, then fill.** Pick at most one blank per verb, choosing randomly among eligible slots. If that gives fewer than `blankCount`, fill the remaining blank slots from leftover eligible triples on any verb. There is no 2-per-verb cap.
- **D-06:** Standard questions have **no verb constraint**. They sample as today, and repeating a verb that a blank uses is fine.

### Sentences on standard questions
- **D-07:** A standard question embeds **any parsed slot** for its triple (`getSentence`), even when that slot fails blank eligibility (leak or distractor failure). The sentence is only shown after answering, so it can't leak. Blank questions always carry their slot.

### Blank eligibility and the leak check (QMIX-04)
- **D-08:** **Leak rule.** Split `before` and `after` on non-letter characters, using Unicode letters (`\p{L}`), so hyphens, apostrophes and punctuation all split. Compare tokens **case-insensitively and accent-exact** (`esta` ≠ `está`, `por` ≠ `pôr`). If any token equals the lowercased correct form, the slot is ineligible. Today's fixture has 0 leaks (exact or case-insensitive), 0 slots with a hyphen or apostrophe next to the blank, and 0 sentence-initial blanks, so this is a guard against future content.
- **D-09:** **Tied-form slots are eligible.** 506 of the 1,200 slots have a correct form that another subject shares in the same tense (imperfect eu/ele, vocês/eles always). The choices are distinct strings, so exactly one is correct, dedupe already removes the duplicate distractor, and the Phase 43 hint line names the subject.
- **D-10:** **Blank distractors** (`pickBlankDistractors`, thin and dedicated) come from the same verb only. First the same tense with other subjects; then the same subject in other tenses, with the preterite/imperfect pair first (reuse `TENSE_PAIRS`). Never use a cross-verb distractor: if one would be needed, the slot is ineligible. The post-condition is 4 distinct strings that include `correctAnswer`.
- **D-11:** **The formIndex guard** rejects a distractor whose `formIndex` entries include the target `{tense, subject}`. If the verb has no `formIndex` (always present remotely, but optional in the type), skip the guard and rely on string distinctness from `correctAnswer`. The slot stays eligible.

### Question shape and store
- **D-12:** `Question = StandardQuestion | BlankQuestion`, discriminated on a required `questionType: "standard" | "fill_in_the_blank"`. Both keep `Triple` + `choices` + `correctAnswer`. Use the discriminated union, not an optional type field.
- **D-13:** `sentence` is a **required key**: `sentence: SentenceSlot | undefined` on standard questions and `sentence: SentenceSlot` on blank questions, following the `learning: LearningContent | undefined` precedent. The golden test compares triples, choices, `correctAnswer` and order against today's output. Every legacy question has `questionType: "standard"`, and `sentence` is undefined when there are no sentences.
- **D-14:** **Keep the Phase 40 store field.** `startQuiz` passes the snapshotted `sentences` (from the same `resolveVerbs()` result) into `generate()`. The store `sentences` field and its Phase 40 tests stay, but screens and the quiz read only `question.sentence`, never the store field or the dataset cache, after `startQuiz`.

### Scoring parity (QMIX-06)
- **D-15:** `score()`, `buildShareMessage()` and the Results screen stay untouched. Pin with tests that a mixed session scores the same way (`answers[i] === q.correctAnswer`) regardless of `questionType`.

### Claude's Discretion
- How sentences get into `generate()`: a 4th trailing param `sentences?: Sentences`, or an options-object change. Keep `random`/`verbs` injection as the test seam.
- The exact helper split: `selectQuizTriples`, `isBlankEligible`, a leak-token helper, `pickBlankDistractors`, a `makeQuestion` factory. Whether to reuse private dedupe helpers from `pickDistractors` or extract them.
- Whether `composeBlanked` lands now or in Phase 43. Phase 41 doesn't need it.
- The minimal `app/quiz.tsx` type adjustments needed to compile against the union.

</decisions>

<canonical_refs>
## Canonical References

**Downstream agents MUST read these before planning or implementing.**

### Requirements and roadmap
- `.planning/REQUIREMENTS.md` QMIX-01..06 (and SENT-03 for the embedding half)
- `.planning/ROADMAP.md` §Phase 41: success criteria 1–6

### Research (locked resolutions)
- `.planning/research/SUMMARY.md` §Resolved Conflicts #1 (blank-first selection, legacy path, `selectQuizTriples`), #4 (`pickBlankDistractors`, formIndex guard), §Pitfalls 1–4 (ambiguous blanks, answer leak, sparse coverage, mid-session swap)
- `.planning/research/ARCHITECTURE.md`, `.planning/research/PITFALLS.md`: detail behind the summary

### Prior phase
- `.planning/phases/40-sentences-data-plumbing-contract/40-CONTEXT.md`: D-04 (lookup by verb name), D-09 (SENT-03 split), D-10 (sparse tests built by cloning the fixture)

### Cross-repo contract
- `.planning/BACKEND-HANDOFF-v1.2.md`: join rule `before + form + after`, sparse semantics
- `__tests__/fixtures/content-verbs-v1.2.sample.json`: real 50-verb / 1,200-slot data to build tests from (clone and trim for sparse cases)

</canonical_refs>

<code_context>
## Existing Code Insights

### Reusable Assets
- `src/quiz/engine.ts`: `generate`, `sampleTriples`, `buildQuestion`, `pickDistractors` (tiered), `TENSE_PAIRS`. The legacy path must reuse these unchanged.
- `src/quiz/random.ts` `shuffle(arr, random)`: an injectable, non-mutating Fisher-Yates shuffle.
- `src/sentences/lookup.ts`: `getSentence(sentences, verb, tense, subject)` (own-property safe, by verb name) and `composeSentence`.
- `src/sentences/types.ts`: `SentenceSlot`, `Sentences`.
- `src/dataset/types.ts`: `Verb.formIndex?: Record<string, FormMatch[]>`, used by the D-11 guard.

### Established Patterns
- Inject randomness and data as trailing params with production defaults (`generate(options, random = Math.random, verbs = localVerbs)`). Tests pass deterministic sequences (`sequence[i++ % sequence.length]!`).
- `noUncheckedIndexedAccess`: lookups are `T | undefined`. Non-null assertions need an invariant comment.
- Union string literals, not `enum`. Shapes live in `types.ts`.

### Integration Points
- `src/store/useQuizStore.ts` `startQuiz`: currently calls `generate(options, undefined, verbs)`. Pass the snapshotted `sentences`.
- `app/quiz.tsx`, `app/results.tsx`: consume `Question`. They must typecheck against the union with no behaviour change.
- Tests: `__tests__/quiz-engine.test.ts` (golden, mix, property), `__tests__/quiz-scoring.test.ts`, `__tests__/quiz-share.test.ts`, `__tests__/useQuizStore.test.ts` / `useQuizStore-snapshot.test.ts` (sentences reach `generate`, and are embedded per question).

</code_context>

<specifics>
## Specific Ideas

- Fixture facts checked 2026-11-08 against `content-verbs-v1.2.sample.json`: 1,200 slots; 0 exact leaks; 0 case-insensitive leaks; 0 hyphen or apostrophe next to the blank; 0 sentence-initial blanks; 506 tied-form slots.
- Property tests to cover: 0, 2 and many eligible slots; a pool under 10 still throws; no duplicate triples; every blank has 4 distinct same-verb choices with exactly one correct; blanks are spread across verbs when 5 or more distinct verbs are eligible.

</specifics>

<deferred>
## Deferred Ideas

None. The discussion stayed within the phase scope.

</deferred>

---

*Phase: 41-question-engine-mix*
*Context gathered: 2026-11-08*
