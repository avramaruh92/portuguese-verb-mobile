# Phase 41: Question Engine & Mix - Research

**Researched:** 2026-11-08
**Domain:** Pure TypeScript quiz-generation logic (no new libraries)
**Confidence:** HIGH (all findings come from reading the actual repo; baseline `npx jest` is 27 suites / 360 tests green)

<user_constraints>
## User Constraints (from CONTEXT.md)

### Locked Decisions
D-01 Build the filtered pool as today; throw `InsufficientVerbsError` up front when `pool.length < 10`.
D-02 Legacy path for zero blanks: if `sentences` is undefined, OR sentences exist but no triple in the filtered pool is blank-eligible, run exactly today's `sampleTriples` + `buildQuestion` with identical RNG consumption; then attach sentences to the standard questions (no RNG). Golden test covers both cases.
D-03 With >=1 eligible slot: `blankCount = min(5, eligible)` (always 5 when >=5 eligible). Draw blanks, then draw `10 - blankCount` standard triples from the rest of the pool (no duplicate triples), then shuffle.
D-04 Order is a plain shuffle of all 10 with the injected RNG. No spread/alternation constraint.
D-05 Distinct verbs first, then fill: at most one blank per verb chosen randomly among eligible slots; if fewer than `blankCount`, fill from leftover eligible triples on any verb. No 2-per-verb cap.
D-06 Standard questions have no verb constraint.
D-07 A standard question embeds any parsed slot for its triple (`getSentence`), even if it fails blank eligibility. Blank questions always carry their slot.
D-08 Leak rule: split `before` and `after` on non-letters using `\p{L}`; compare tokens case-insensitively and accent-exact; any token equal to lowercased correct form makes the slot ineligible.
D-09 Tied-form slots are eligible.
D-10 `pickBlankDistractors`: same verb only. First same tense / other subjects; then same subject / other tenses with preterite<->imperfect pair first (reuse `TENSE_PAIRS`). Never cross-verb: if needed, slot is ineligible. Post-condition: 4 distinct strings including `correctAnswer`.
D-11 formIndex guard: reject a distractor whose `formIndex` entries include the target `{tense, subject}`. No `formIndex` on the verb: skip the guard, rely on string distinctness.
D-12 `Question = StandardQuestion | BlankQuestion`, discriminated on required `questionType: "standard" | "fill_in_the_blank"`. Both keep `Triple` + `choices` + `correctAnswer`.
D-13 `sentence` is a required key: `SentenceSlot | undefined` on standard, `SentenceSlot` on blank. Golden test compares triples, choices, `correctAnswer`, order against today's output; legacy questions have `questionType: "standard"`, `sentence` undefined when no sentences.
D-14 Keep the Phase 40 store `sentences` field. `startQuiz` passes the snapshotted `sentences` into `generate()`. Screens/quiz read only `question.sentence` after `startQuiz`.
D-15 `score()`, `buildShareMessage()`, Results stay untouched; pin with tests that a mixed session scores identically regardless of `questionType`.

### Claude's Discretion
- Sentences into `generate()`: 4th trailing param `sentences?: Sentences` vs. options-object change (keep `random`/`verbs` injection).
- Helper split (`selectQuizTriples`, `isBlankEligible`, leak-token helper, `pickBlankDistractors`, `makeQuestion`); reuse or extract dedupe helpers.
- Whether `composeBlanked` lands now or Phase 43.
- Minimal `app/quiz.tsx` adjustments to compile.

### Deferred Ideas (OUT OF SCOPE)
None. All UI (blank rendering, example panel, hint line, Next footer, a11y) is Phases 42-43. No feedback payload changes. No bundled offline sentences.
</user_constraints>

<phase_requirements>
## Phase Requirements

| ID | Description | Research Support |
|----|-------------|------------------|
| QMIX-01 | 10-question mix, up to 5 blanks, random order | `selectQuizTriples` + final `shuffle`; section "Algorithm" |
| QMIX-02 | Respect selected tenses / verb mode, no repeated triple | Selection draws only from the filtered `pool`; blanks removed from pool before standard draw (triple-key set) |
| QMIX-03 | Sentences undefined => output identical to today; <5 eligible => standard fill, no new error | D-02 legacy path; golden test |
| QMIX-04 | Blank has 4 distinct same-verb options, one correct, no distractor also valid, no answer leak | `isBlankEligible` + `pickBlankDistractors` + leak tokens |
| QMIX-05 | Spread blanks across verbs | distinct-verb-first selection |
| QMIX-06 | Score/share/Results identical for both types | Tests only; code untouched |
| SENT-03 (embed half) | Each question embeds its sentence or none | `sentence` key on every question; store passes snapshot |
</phase_requirements>

## Summary

This is a pure-logic change in `src/quiz/engine.ts` and `src/quiz/types.ts`, plus a one-line change in `src/store/useQuizStore.ts` and a test-literal fix. No libraries are needed. The riskiest part is keeping the legacy path byte-identical, which means keeping the exact call order `sampleTriples(pool, 10, random)` then `sampleds.map(buildQuestion)` and not touching `pickDistractors`/`shuffle`.

Compile impact is smaller than feared: the only production consumers of `Question` are via `session.questions[i]` in `app/quiz.tsx`; every use there reads `.verb/.tense/.subject/.choices/.correctAnswer`, and `selectExplanation` takes a structural `{tense, subject}` so a union passes unchanged. `score()` reads only `q.correctAnswer`. The one compile break is `__tests__/quiz-scoring.test.ts` `buildSession()` (builds `Question` literals without `questionType`/`sentence`); `npm run typecheck` covers `__tests__`, so it must be updated. Check `app/results.tsx`, `src/quiz/share.ts` do not construct questions (grep for `Question\b` in `src`/`app` finds only `types.ts` and `engine.ts`). [VERIFIED: grep of repo]

**Primary recommendation:** Add a new `selectQuizTriples`-based branch inside `generate()` that is entered only when at least one eligible blank exists; otherwise fall through to the untouched legacy two-liner and wrap results with `{ ...q, questionType: "standard", sentence: getSentence(...) }`. Freeze a golden fixture from HEAD output BEFORE editing the engine.

## Architectural Responsibility Map

| Capability | Primary Tier | Secondary | Rationale |
|------------|-------------|-----------|-----------|
| Mix selection, eligibility, distractors | Pure domain (`src/quiz/engine.ts`) | — | Framework-free, injectable RNG |
| Sentence snapshot plumbing | Store (`useQuizStore.startQuiz`) | `dataset/source` | Snapshot from same `resolveVerbs()` result |
| Per-question sentence | `Question` object | — | Quiz never reads dataset cache after start |
| Scoring/share | Unchanged `src/quiz/scoring.ts`, `share.ts` | — | Pin by tests only |

## Standard Stack

No new packages. Uses existing TypeScript (strict, `noUncheckedIndexedAccess`), Jest `jest-expo`. Package Legitimacy Audit: not applicable (no installs).

## Current Code Facts (verified)

Exact signatures today:
- `generate(options: GenerateOptions, random: () => number = Math.random, verbs: Verb[] = localVerbs): QuizSession`
- `sampleTriples(pool: readonly Triple[], count: number, random): Triple[]` — throws `InsufficientVerbsError(pool.length, count)` if `pool.length < count`, else `shuffle(pool, random).slice(0, count)`
- `buildQuestion(triple, allVerbs: readonly Verb[], random): Question` — returns `{ ...triple, choices, correctAnswer }`
- `pickDistractors(verb, tense, subject, allVerbs, random): string[]`
- `shuffle<T>(items, random): T[]` — Fisher-Yates from `i = len-1` down to 1, `j = floor(random()*(i+1))`; consumes `len-1` randoms, non-mutating.
- `QUESTIONS_PER_SESSION = 10`, `DISTRACTOR_COUNT = 3`, `TENSE_PAIRS` are module-private consts in `engine.ts` (not exported). Export what you need (`TENSE_PAIRS`) or keep new code in the same file.
- Store: `generate(options, undefined, verbs)` at `startQuiz`; `sentences` already destructured from `resolveVerbs()` and already stored. Change to `generate(options, undefined, verbs, sentences)`.
- Sentence types: `SentenceSlot = { before, after, translation }` (Zod-inferred); `Sentences = { version: 1; verbs: Record<verb, Partial<Record<Tense, Partial<Record<Subject, SentenceSlot>>>>> }`; parsed containers are null-prototype objects. `getSentence(sentences, verb, tense, subject)` is own-property safe; use it only (never index `sentences.verbs[...]` directly). `composeSentence(slot, form)` = `before + form + after`.

### Legacy RNG consumption order (for the golden)
Order of `random()` calls today: (1) `shuffle(pool)` = `pool.length - 1` calls; then for each of the 10 sampled triples in order: (2) `shuffle(sameVerbCandidates)` (n-1 calls, n = distinct other-subject forms != correct, <= 5); (3) tier-2 `shuffle` of other tenses (3 calls, or 2 when a TENSE_PAIR exists), only if fewer than 3 chosen; (4) tier-3 two shuffles of same-class/other-class verbs only if still short; (5) `shuffle([correct, ...3 distractors])` = 3 calls. Do NOT hand-derive expected values from this; freeze real output (below).

## Architecture Patterns

### Algorithm (recommended)

```ts
// engine.ts (sketch)
export function generate(options, random = Math.random, verbs = localVerbs, sentences?: Sentences): QuizSession {
  const eligibleVerbs = /* unchanged filter */;
  const pool = /* unchanged flatMap */;
  if (pool.length < QUESTIONS_PER_SESSION) throw new InsufficientVerbsError(pool.length, QUESTIONS_PER_SESSION); // D-01 up front; same error values as sampleTriples would throw

  const eligibleBlanks = sentences ? pool.filter(t => isBlankEligible(t, eligibleVerbs, sentences)) : [];  // NO random() calls here
  if (eligibleBlanks.length === 0) {
    // D-02 legacy: identical to today
    const sampled = sampleTriples(pool, QUESTIONS_PER_SESSION, random);
    return { questions: sampled.map(t => ({ ...buildQuestion(t, eligibleVerbs, random), questionType: "standard", sentence: getSentence(sentences, t.verb, t.tense, t.subject) })) };
  }
  // D-03/05: blanks first
  ...
}
```

Key rules for the planner:
1. Eligibility determination must be RNG-free (so the zero-eligible fall-through consumes RNG exactly like legacy). Distractor *selection* (random) happens only after the triple is chosen as a blank; eligibility only needs a deterministic "is there a valid 4-set" check (count of candidate distinct forms >= 3 after guard). Compute candidates deterministically (ordered list, no shuffle) for the check; reuse the same candidate-gathering function for the real pick, shuffling within tiers.
2. Pool is computed once; build a `Set<string>` key (`${verb}|${tense}|${subject}`) to remove chosen blank triples from the pool before drawing standards -> no duplicate triples. Standards: `shuffle(rest, random).slice(0, 10 - blankCount)` then `buildQuestion` (existing cross-verb tiers allowed). Pool minus blanks has >= 10 - blankCount items since `pool.length >= 10` and blankCount <= 5.
3. Verb spread: group eligible triples by verb; shuffle the verb-group list (or shuffle eligible then take first-per-verb); pick one random triple per verb until `blankCount` reached; if short, fill from leftover eligible triples (shuffled). Shuffle eligible triples once, then a single pass "first unseen verb" + second pass "leftovers" is the simplest deterministic-with-injected-RNG implementation.
4. Final `shuffle(allTen, random)`.
5. Standard questions in the mix path also get `questionType: "standard"` and `sentence: getSentence(...)` (D-07, no RNG).
6. `isBlankEligible(triple)`: slot via `getSentence` exists; leak check on `slot.before`/`slot.after`; blank distractor availability (>= 3 distinct valid same-verb forms). Verb found by name in `eligibleVerbs` (lookup by `v.verb`, matching `buildQuestion`).

### Leak tokenizer
```ts
const tokens = (s: string) => s.split(/[^\p{L}]+/u).filter(Boolean).map(t => t.toLowerCase());
const leaks = tokens(slot.before + " " + slot.after).includes(correct.toLowerCase());
```
Unicode `\p{L}` with the `u` flag: Hermes supports the `u` flag and property escapes in modern RN, but Hermes Unicode property-escape support is the least-certain piece [ASSUMED]; Jest (Node) will pass regardless, so it will not catch a Hermes gap. Mitigation option: if Hermes lacks `\p{L}`, a regex construction error occurs at module load, i.e. would crash the quiz. Planner should add a defensive fallback or a manual device check task (see Open Questions). Note `toLowerCase()` on accents is accent-exact (no normalize), per D-08. Content is NFC-enforced by `parseSentences`.

### pickBlankDistractors
Return `[correct, ...3 distractors]` order irrelevant (caller shuffles choices with `shuffle([correct, ...d], random)`). Candidate order: tier A = distinct forms of other subjects in same tense; tier B = same subject, other tenses (pair tense first via `TENSE_PAIRS`). Exclude: equal to `correctAnswer`, already chosen, and (if `verb.formIndex`) forms whose `formIndex[form]` contains `{tense, subject}` of the target. Take first 3; fewer than 3 => ineligible.

Gotcha on D-11: `formIndex` is keyed by the FORM STRING and maps to `FormMatch[]` (`{tense, subject}`); fixture example `"abrimos": [{present_indicative, nos},{preterite, nos}]`, 272 multi-match forms in the fixture. A candidate form whose entry contains the target is necessarily string-equal to the correct form (the target's own form), so with string distinctness the guard is redundant on consistent data; it is a belt-and-braces check for corrupted data. Look up with `Object.prototype.hasOwnProperty.call(formIndex, form)` or `formIndex[form] ?? []` guarded against inherited keys (remote JSON is plain objects; a form like "constructor" is not realistic but use hasOwn for consistency with `getSentence`). Do NOT use the guard to reject a form that merely matches a *different* slot also (that is the normal tied case, and rejecting it would shrink the pool needlessly).

### Types
```ts
interface QuestionBase extends Triple { choices: string[]; correctAnswer: string }
export interface StandardQuestion extends QuestionBase { questionType: "standard"; sentence: SentenceSlot | undefined }
export interface BlankQuestion extends QuestionBase { questionType: "fill_in_the_blank"; sentence: SentenceSlot }
export type Question = StandardQuestion | BlankQuestion;
```
`types.ts` importing `SentenceSlot` from `../sentences/types` is cycle-safe (sentences/types imports only dataset/types and schema type). Keep `buildQuestion`'s return type as legacy base (or `StandardQuestion` with `sentence: undefined`) and wrap in a `makeQuestion` factory so the golden compares the right shape. Easiest for existing tests: keep `buildQuestion` returning `{...triple, choices, correctAnswer}` typed as a new exported `QuestionCore`, and have `generate` add the discriminant; existing `buildQuestion` tests (they use `toEqual`-style or property reads; verify) keep passing. If existing tests `toEqual` a `buildQuestion` result against a literal without `questionType`, do not change `buildQuestion`.

### App compile adjustments
`app/quiz.tsx` and `app/results.tsx` need no code change expected; run `npm run typecheck` to confirm. Only fix if tsc complains.

## Don't Hand-Roll
| Problem | Use Instead |
|---------|-------------|
| RNG shuffling | existing `shuffle(items, random)` |
| Sentence lookup | `getSentence` (own-property safe) |
| Join | `composeSentence` (not needed this phase) |
| Preterite/imperfect pairing | existing `TENSE_PAIRS` (export it) |

## Common Pitfalls

1. **Eligibility consuming RNG** — breaks D-02 zero-eligible golden. Keep it deterministic. Warning sign: golden for "sentences present, zero eligible" fails while "undefined" passes.
2. **Calling sampleTriples before the eligibility branch** — would consume RNG on the mix path (harmless) but on legacy path the pool-size check must stay equal. Moving the `< 10` throw up front is safe because `sampleTriples` throws the same error with the same `eligibleCount`.
3. **Direct `sentences.verbs[v]` indexing** — null-prototype containers + `noUncheckedIndexedAccess`; always `getSentence`.
4. **Duplicate triples** — blanks and standards drawn from the same pool; remove blank keys before standard draw.
5. **`buildQuestion` mutated** — tests in `__tests__/quiz-engine.test.ts` (lines ~311-590) pin its RNG usage; don't alter `pickDistractors`.
6. **`quiz-scoring.test.ts` buildSession literal** fails `npm run typecheck` (jest itself won't complain; babel strips types). Update it and add a mixed-type case.
7. **Store `startQuiz` error path** — unchanged; `InsufficientVerbsError` still thrown synchronously from `generate` inside the `try`.
8. **Score/share parity** `score()` uses `answers[i] === q.correctAnswer` only; blank `correctAnswer` must be the bare conjugated form (not the composed sentence), as the Phase 40 join rule composes around it.
9. **Tied forms in choices** — `choices` must be `new Set(choices).size === 4`; a tied form in another tense/subject equal to correct is deduped by exclusion.
10. **Hermes `\p{L}`** — see Open Questions.

## Golden test construction

1. Before editing the engine, add a one-off script (scratchpad, not committed) that runs `generate` at HEAD with a deterministic seeded RNG (e.g. mulberry32, ~6 lines, defined in the test file; no seed helper exists in repo today) for several option sets using the bundled `verbs` (and the v1.2 fixture verbs if desired): e.g. `{tenses: all 4, mixed}`, `{["preterite","imperfect"], regular_only}`, `{["present_indicative"], irregular_only}` x a few seeds. Dump `JSON.stringify(session.questions)` to a frozen literal/JSON in `__tests__/fixtures/` (e.g. `quiz-golden-legacy.json`).
2. The test runs the NEW `generate` for (a) `sentences` undefined and (b) a `Sentences` object whose slots all fail eligibility (or that covers only verbs/tenses outside the filter, e.g. a sentences map containing only `"ser"` while mode is `regular_only`... simplest: one slot with a leak, or an empty-ish valid map for an unrelated verb) with the same seeds, strips `questionType`/`sentence` and `toEqual`s the frozen JSON; additionally asserts every question has `questionType === "standard"` and, in (a), `sentence === undefined`.
3. Also assert RNG call count equality (wrap `random` in a counter) against the frozen count, which catches extra consumption that happens to not alter the output.
4. Jest `toEqual` treats `sentence: undefined` as equal to a missing key; use `toStrictEqual` on the embedded-shape assertion, or explicitly `expect("sentence" in q).toBe(true)` to pin D-13's required key.

## Sparse / eligibility fixture building

- Load `__tests__/fixtures/content-verbs-v1.2.sample.json` via `require`/`import` JSON (see `contract-fixture-v1.2.test.ts` for how it is loaded); `parseSentences(fixture.sentences)` gives `Sentences`; verbs `fixture.verbs` already match `Verb[]` (with `formIndex`; 50 verbs, 13 irregular, 1,200 slots).
- Zero eligible: pass `parseSentences` result for a different verb only, or `deepClone` and delete the slots of all in-pool verbs; or inject a leak by setting `after` to contain the correct form for every slot of the pool.
- Exactly 2 eligible: clone and keep sentences for just two slots (two different verbs and also two same-verb to exercise fill-in).
- Many/spread: use full fixture; assert `new Set(blank verbs).size === 5` when >=5 distinct verbs eligible.
- Distinct-verb relaxation: sentences for only 3 verbs, many slots each => 5 blanks, 3 verbs.
- Leak: slot with `before:"Eu "`, `after:" abro."` style; check accent-exact (`esta` slot with correct `está` remains eligible) and punctuation/hyphen split (`"abre-o"`).
- Distractor shortage: a handcrafted `Verb` whose conjugations are all identical across subjects/tenses (see the existing `allCollisionVerb()` helper in `quiz-engine.test.ts` ~line 588) => slot ineligible, never gets cross-verb distractors. Verify D-11 with a verb whose `formIndex[candidate]` includes the target (inconsistent data) => candidate rejected.
- Pool under 10 still throws (existing test at ~line 296 shows the single-irregular-verb pattern: 1 verb x 1 tense = 6 slots).
- Use `mockRandom` (existing helper) or seeded mulberry32 for property loops (e.g., 200 seeds, assert invariants; keeps tests under 1s).

## Code Examples (store)

```ts
// useQuizStore.ts startQuiz
const session = generate(options, undefined, verbs, sentences);
```
Store test: spy via `jest.mock("../src/quiz/engine")` is heavy; prefer asserting end-state: with remote sentences fixture mocked into `resolveVerbs`, `session.questions` include `questionType` `fill_in_the_blank` entries whose `sentence` deep-equals the slot, and after a later refresh (existing snapshot test pattern in `useQuizStore-snapshot.test.ts`) questions are unchanged.

## State of the Art / Environment

No external dependencies. Node 25 in shell vs pinned 22.23.2 — irrelevant to jest here. Runtime State Inventory: not a rename phase — omitted.

## Assumptions Log

| # | Claim | Section | Risk if Wrong |
|---|-------|---------|---------------|
| A1 | Hermes (RN 0.86, Expo 57) supports `\p{L}` with the `u` flag in regex literals | Leak tokenizer | Module-load/parse failure or wrong split on-device while Jest passes; needs a device check or fallback (e.g. a Latin-range character class `[^A-Za-zÀ-ÖØ-öø-ÿ]`) |
| A2 | All current verbs have enough same-verb distinct forms (>=3) so nearly all fixture slots are eligible | Algorithm | Fewer eligible slots than expected; only affects test expectations, not correctness. Verify by counting in a test |

## Open Questions (RESOLVED)

1. **Hermes `\p{L}` support**
   - Known: D-08 chooses `\p{L}`; CONTEXT confirms Jest-side fixture facts only.
   - Unclear: on-device Hermes behavior was not verified here.
   - Recommendation: planner adds a small verification step (docs check / simulator run) or implement tokenizer with an explicit Latin-letters class including Portuguese accents, which satisfies D-08 intent ("accent-exact, non-letters split") without relying on property escapes. If planner must honour `\p{L}` literally, flag for user.
   - **RESOLVED:** Plan 41-02 uses the explicit class `[^A-Za-zÀ-ÖØ-öø-ɏ]+` (no `u` flag), with a test proving token equivalence to `\p{L}` over all 1,200 fixture slots.
2. **`buildQuestion` return type** — whether to keep legacy shape and add discriminant in `generate` (recommended) or change `buildQuestion` itself; the second forces editing ~20 existing assertions.
   - **RESOLVED:** `buildQuestion` keeps the legacy shape (typed `QuestionCore`); `generate` adds `questionType`/`sentence` via `toStandardQuestion`/`toBlankQuestion` (Plans 41-02, 41-03).

## Environment Availability

Skipped: code/test-only changes; `npx jest` runs locally (27 suites, 360 tests passing at baseline).

## Validation Architecture

### Test Framework
| Property | Value |
|----------|-------|
| Framework | Jest via `jest-expo` ~57 (config in `package.json`), plain unit tests in `__tests__/` |
| Config file | `package.json` `"jest": { "preset": "jest-expo" }` |
| Quick run | `npx jest __tests__/quiz-engine.test.ts __tests__/quiz-scoring.test.ts __tests__/quiz-share.test.ts __tests__/useQuizStore.test.ts __tests__/useQuizStore-snapshot.test.ts` |
| Full suite | `npm test && npm run typecheck && npm run lint` |

### Phase Requirements -> Test Map
| Req ID | Behavior | Test Type | Automated Command | File Exists? |
|--------|----------|-----------|-------------------|-------------|
| QMIX-01 | 10 questions, exactly 5 blanks when >=5 eligible, order shuffled (blank index set varies across seeds) | unit/property | `npx jest __tests__/quiz-engine-mix.test.ts` | Wave 0 (new) |
| QMIX-02 | tenses/verbMode respected; no duplicate triple key over many seeds; pool<10 throws | property | same | Wave 0 |
| QMIX-03 | Golden: undefined sentences and zero-eligible match frozen legacy output + RNG count; 2 eligible => 2 blanks + 8 standards, no error | golden/unit | `npx jest __tests__/quiz-engine-golden.test.ts` | Wave 0 (+ fixture JSON captured at HEAD) |
| QMIX-04 | blank: 4 distinct same-verb choices, exactly one === correctAnswer, formIndex guard, leak cases, tied-form eligible, shortage => ineligible | unit | `npx jest __tests__/quiz-engine-mix.test.ts -t blank` | Wave 0 |
| QMIX-05 | >=5 eligible verbs => 5 distinct blank verbs; fewer verbs => relaxed fill | unit | same | Wave 0 |
| QMIX-06 | mixed session `score()` and `buildShareMessage()` same as for all-standard; types don't change result | unit | `npx jest __tests__/quiz-scoring.test.ts __tests__/quiz-share.test.ts` | exists (extend; fix `buildSession` literal) |
| SENT-03 | every question has `sentence` key; blank slot deep-equals source; `startQuiz` passes snapshot sentences; refresh mid-quiz does not alter questions | unit/integration | `npx jest __tests__/useQuizStore.test.ts __tests__/useQuizStore-snapshot.test.ts` | exists (extend) |
| compile | app/quiz.tsx, results.tsx typecheck against union | static | `npm run typecheck` | exists |

### Sampling Rate
- Per task commit: quick run above
- Per wave merge: `npm test && npm run typecheck && npm run lint`
- Phase gate: full suite green

### Wave 0 Gaps
- [ ] Capture frozen legacy output from HEAD (before engine edit) into `__tests__/fixtures/` + `__tests__/quiz-engine-golden.test.ts`
- [ ] `__tests__/quiz-engine-mix.test.ts` (seeded RNG helper, fixture loaders, clone/trim helpers)
- [ ] Update `buildSession` in `__tests__/quiz-scoring.test.ts` for the new `Question` shape

## Security Domain

Applicable: V5 input validation only — sentences are already Zod/NFC-validated and own-property-accessed at Phase 40; this phase adds no I/O. Keep using `getSentence` and hasOwn for `formIndex` lookups (prototype-key safety). No auth/crypto/session surface.

## Project Constraints (from CLAUDE.md)

- TypeScript strict + `noUncheckedIndexedAccess`; non-null assertions only with an invariant comment.
- Named exports only in `src/`; no barrels; relative imports without extension; `import type` for types.
- Union string literals, not `enum`; shapes in `types.ts`; one concern per file.
- Inject randomness/data as trailing params; tests in `__tests__/<domain>-<module>.test.ts`; no `@testing-library/react-native`.
- No `console.*`; Phase/decision IDs in comments (D-xx, QMIX-xx).
- Feedback contract and `POST /feedback` payload unchanged; no backend/Supabase access.
- Run `npm run lint`, `npm run typecheck`, `npm test` before commit; start work via a GSD command.

## Sources

### Primary (HIGH)
- Repo reads: `src/quiz/{engine,types,random,scoring}.ts`, `src/sentences/{lookup,schema,types}.ts`, `src/store/useQuizStore.ts`, `src/dataset/types.ts`, `src/learning/{types,explain}.ts`, `app/quiz.tsx` (grep), `__tests__/quiz-engine.test.ts`, `__tests__/useQuizStore-snapshot.test.ts`, `__tests__/fixtures/content-verbs-v1.2.sample.json` (inspected via script), `npx jest` baseline run.
- `.planning/phases/41-question-engine-mix/41-CONTEXT.md`

### Not consulted
- Milestone research files (SUMMARY/ARCHITECTURE/PITFALLS) were not re-read; CONTEXT.md already encodes their resolutions. Hermes regex support not checked online.

## Metadata

**Confidence:** HIGH on repo facts and algorithm; MEDIUM on Hermes `\p{L}` (A1).
**Research date:** 2026-11-08 | **Valid until:** repo-state dependent (stable until Phase 41 executes)
