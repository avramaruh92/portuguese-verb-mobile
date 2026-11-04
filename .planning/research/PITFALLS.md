# Domain Pitfalls

**Domain:** Adding post-answer example sentences and `fill_in_the_blank` multiple-choice to the existing Lafa quiz (mobile front end only)
**Milestone:** v1.2 Quiz Learning Improvements
**Researched:** 2026-11-04
**Overall confidence:** MEDIUM-HIGH. Code-integration pitfalls are read directly from `src/quiz/engine.ts`, `app/quiz.tsx`, `src/feedback/schema.ts`, and CONVENTIONS/ARCHITECTURE (HIGH). Portuguese linguistics and the sentence-block shape come from grammar knowledge plus the backend v1.2 research file (MEDIUM). RN accessibility and Dynamic Type behaviours are from established RN/iOS knowledge and not re-verified this session (MEDIUM-LOW, flagged per item). Backend strictness of `POST /feedback` is unverified (LOW).

Assumed contract (from the milestone brief): `sentences` is optional and sparse, shaped verb -> tense -> subject -> `{ before, after, translation }`; the displayed sentence is `before + form + after`. No local copy of sentences exists. Offline or missing means standard-only quiz with no example panel.

Phase labels below use placeholder names. Map them to the real roadmap:
- **P-Schema**: sentences Zod schema, remote parse, store snapshot
- **P-Engine**: question types, blank generation, mixing, coverage
- **P-Panel**: example panel UI, a11y, layout
- **P-Wire**: quiz screen integration, feedback payload, results/share
- **P-Test**: test seams and regression pass

---

## Critical Pitfalls

### Pitfall 1: Blank question has more than one defensible answer
**What goes wrong:** The learner picks a grammatically valid option and is told it is wrong. Sources specific to this dataset and this engine:
- `eu` and `ele_ela` share the imperfect (`falava`) in essentially every verb; `voces` and `eles_elas` share every tense; `nós` present equals `nós` preterite for every `-er`/`-ir` verb (`comemos`, `partimos`) and for `-ar` verbs differs only by the accent (`falamos` vs `falámos`), which a learner at A1-A2 will not distinguish.
- Dropped subject pronoun: `___ ao mercado todos os dias.` accepts `vou`, `vais`, `vai`, `vamos`, `vão`.
- `você`/`vocês` take 3rd-person forms, so a `voces` sentence with a plural noun also fits `eles_elas` (same string, so harmless), but a `você` sentence fits `ele_ela`. Do not let backend or UI produce singular `você` as a subject cue.
- Present is natural for near future (`Amanhã falo com ele`), so a future blank with only `amanhã` also accepts the present form.
- Preterite versus imperfect with no time cue (`Quando eu era criança, ___` fits both for many verbs).

**Why it happens:** The existing `pickDistractors` guarantees *distinct strings* (it dedupes with a `Set` and `exclude`) but knows nothing about *sentence validity*. In the standard format the prompt shows verb + tense + subject, so any distinct string is wrong by construction. In a cloze the learner sees only the sentence, so distinct strings that also fit the sentence become valid answers. Reusing `pickDistractors` unchanged for blanks imports Tier 2 (same subject, other tense) and Tier 3 (other verbs) candidates that were designed for a different question shape.

**Consequences:** Demoralised A1-A2 learners, false rules learned, spurious `POST /feedback` reports that look like content bugs.

**Prevention (mobile-side, since the backend only controls sentence-level cues):**
1. Keep the existing meta row (translation, tense label, subject label) visible on blank questions. It is the disambiguator. Do not "clean up" blank screens by removing tense/subject; with it shown, `falamos` present vs preterite ties cease to matter because the learner is told the target cell.
2. Build blank distractors with their own function (`pickBlankDistractors`), not by reusing `pickDistractors` blindly. Priority: same verb, same tense, other subjects (agreement rules them out when the sentence has an explicit subject). Only fall back to same verb other tense if needed, and then exclude any form whose string equals the correct answer or any tie sibling.
3. Exclude by string equality against the correct answer **and** against every other option already chosen (the current code does this; keep it). Add a post-condition assertion in `buildBlankQuestion`: `new Set(choices).size === 4` and `choices.includes(correctAnswer)`. Throw or skip the sentence rather than ship a 3-option question.
4. If the correct form is tied with another slot of the same verb, do not use the tied sibling as a distractor. It is the same string anyway, so the `Set` handles it, but verify the deduped pool still has at least 3 candidates; if not, skip that sentence and try another triple.
5. Do not try to detect semantic validity at runtime. Treat it as a backend authoring problem (the backend research file covers cue lexicons). Mobile's job is: tense/subject label shown, same-tense distractors first, no duplicate strings, and a visible "Report a problem" path.
6. Keep the report button available after the answer on blank questions (it already is: hidden until `lockedChoice !== null`).

**Detection:** Jest property test: for 1,000 seeded generations, every blank has exactly 4 distinct choices containing the answer. Manual QA on `nós` present/preterite and `eu`/`ele` imperfect sentences. Spike in `/feedback` rows for blank questions.

**Phase:** P-Engine (distractor function, assertions); P-Wire (keep meta row); backend owns sentence cues.

---

### Pitfall 2: Answer leaks in the blank question
**What goes wrong:** The question is answerable without knowing the conjugation.
- The sentence itself contains the form (a `before`/`after` that repeats the verb, or an earlier sentence in the same session shows the answer).
- The English `translation` is shown **before** answering and gives away tense/person ("He was eating" reveals imperfect + 3sg).
- The translation is shown for blank questions but not standard ones, so presence of the panel pre-answer is a tell.
- Option order hints: `shuffle([correctAnswer, ...distractors])` is fine, but a stable sort or `choices` built in tier order would leak; a Fisher-Yates with a bad injected random in tests masks bugs.
- Option length/shape: all distractors from other tenses of the same verb share a stem, and the correct one is the only one with a different suffix pattern; or the correct answer is the only multi-accent form.
- `key={choice}` plus the correct choice highlighted after lock is fine, but do not pre-highlight anything.
- Cross-question leak: the same sentence reused, or two sentences for the same verb in one session reveal each other's forms.

**Why it happens:** Teams reuse the post-answer example panel component for the question stem, or show the translation "for helpfulness".

**Prevention:**
- Blank stem shows `before + "_____" + after` only. The English translation appears only in the post-answer example panel, never in the stem. Decision to encode in the plan: the translation is post-answer for **both** question types.
- Validate at parse time that `before + after` does not contain the correct form as a whole token (token-level, Unicode-aware, using `(?<![\p{L}])form(?![\p{L}])` with the `u` flag; `includes()` is useless because 478 of 1,200 backend slots are substrings of other forms of the same verb). Drop that sentence (do not throw) and log nothing; count it for coverage.
- Dedupe by verb within a session: at most one blank per verb. This also helps coverage diversity.
- Shuffle after building choices (already done in `buildQuestion`); keep the injected `random` seam for blanks and test that the correct index is roughly uniform over seeded runs.
- Do not display the post-answer example before lock. The example panel renders only when `lockedChoice !== null`.

**Detection:** Test that blank stem strings never include `translation`. Test that no blank stem contains the correct token. Chi-square-ish positional check on correct index.

**Phase:** P-Schema (token check on parse), P-Engine (one blank per verb, shuffle), P-Panel (render gating).

---

### Pitfall 3: Unicode normalization and string equality
**What goes wrong:** `selectedAnswer === correctAnswer` (and `resolveChoiceStyle`, `lockedChoice !== question.correctAnswer`) silently fails or succeeds wrongly when strings come from two sources in different normalization forms: the dataset forms (`verbs[].conjugations`) and the sentence's displayed form. Also `falámos` NFD (`a` + U+0301) vs NFC (`á`) renders identically but compares unequal. Also the sentence may carry its own form text, which you may be tempted to compare to the correct answer to locate the highlight span.

**Why it happens:** The project convention forbids normalizing dataset strings ("byte-for-byte"). That is right for dataset forms, but sentences are new text from a different pipeline, and the highlight/locate logic needs a comparison.

**Prevention:**
- Single source of truth for the answer: the blank's `correctAnswer` is `verb.conjugations[tense][subject]`, exactly as the standard type. The sentence supplies only `before`/`after`; the displayed form is **always** the dataset form inserted between them, never text from the sentence payload. That makes highlight location structural (it is the middle segment) with **no string search and no normalization**.
- Choices are the dataset strings as-is. Selection compares dataset string to dataset string, so the existing no-normalize convention holds.
- Do not run `.normalize()` on dataset forms. Where a test needs to prove NFC cleanliness, assert on **sentence** `before`/`after` (`s === s.normalize("NFC")`) at parse time in the Zod schema (`.refine`) and drop non-NFC sentences, rather than mutating them. Normalizing sentence text is acceptable (it is new, not dataset), but dropping is safer and consistent with the "degrade silently" convention.
- Whitespace: assert `before` ends with a space (or opening punctuation) and `after` begins with space or punctuation; otherwise `before + form + after` may glue words ("Eucomo"). Decide the contract with the backend (does `before` include the trailing space?). Verify against the first real payload.

**Detection:** Unit test with an NFD `falámos` fixture: schema drops NFD sentences; engine never reads a form out of the sentence payload.

**Phase:** P-Schema (NFC refine, spacing contract), P-Engine (answer from dataset only).

---

### Pitfall 4: Sparse coverage breaks the 5+5 mix or throws InsufficientVerbsError
**What goes wrong:** Under narrow filters (one tense, `irregular_only`, few verbs with sentences), the pool of triples that have a sentence is smaller than 5. Current `sampleTriples` throws `InsufficientVerbsError(pool.length, count)` when `pool.length < count`. Naively sampling 5 blank triples from the sentence-bearing pool would either throw (breaking quizzes that worked before v1.2, a regression) or produce fewer than 5 blank questions and an unbalanced quiz. Also: a sentence exists for a triple but the 4-option set cannot be built (imperfect/preterite have as few as 4 distinct forms per verb; Pitfall 1 shrinks it further).

**Why it happens:** The new requirement ("5 standard + 5 blank") is stated as a fixed ratio but data availability is sparse by contract. Treating blank as mandatory couples quiz start to content coverage.

**Prevention:**
- Blank is a **best-effort upgrade**, never a precondition. Algorithm:
  1. Build the standard pool exactly as today and sample 10 standard triples (preserves existing `InsufficientVerbsError` semantics, so no regression).
  2. Compute the blank-eligible set: filtered triples that have a valid sentence **and** can form 4 distinct options.
  3. Choose `k = min(5, eligibleBlankCount)` of the sampled 10 (preferably triples that are already in the sample and eligible; otherwise swap in eligible triples) to convert to blank; the rest stay standard. A quiz is therefore 10 questions, with 0 to 5 blanks, never fewer than 10 total.
  4. If `sentences` is `undefined` (local fallback, parse failure), `k = 0`, i.e. today's behaviour exactly.
- Randomise which positions are blank (shuffle the type assignment with the injected `random`), not "first 5 standard then 5 blank".
- Scoring stays "one point per correct, out of `session.questions.length`" (10). Do not score out of 5+5 separately.
- The `InsufficientVerbsError` message path stays unchanged; add no new error class unless a caller branches on it.
- Tell the user nothing about missing blanks (consistent with the silent-fallback ethos). Do not show "only 3 fill-in-the-blank today".
- Be explicit in requirements that "5 blank" is a target, not a guarantee, and record this as a decision, since a verifier reading "5 standard + 5 blank" literally will flag partial mixes as failures.

**Detection:** Tests: (a) `sentences` undefined -> 10 standard, same RNG sequence yields same questions as before v1.2 (golden test); (b) 2 eligible blanks -> 2 blank + 8 standard; (c) 100 eligible -> exactly 5 blank; (d) narrow filter with pool < 10 still throws as before.

**Phase:** P-Engine (primary), P-Test (golden regression test).

---

### Pitfall 5: Sentences swapped mid-session by background refresh
**What goes wrong:** `startQuiz` snapshots `verbs`, `learning`, `source` into the store. If `sentences` is read from `resolveVerbs()` or the module cache at render time (for example in the example panel via a hook), a stale-while-revalidate refresh (`refreshInBackground` when the cache was `local`) can change or add `sentences` after question generation. The quiz would show an example panel for a question that was generated standard-only, or a different sentence than the blank that was displayed.

**Prevention:**
- Add `sentences` to the same snapshot in `startQuiz` and `initialState` (typed default `undefined as Sentences | undefined`, reset by `reset()`), mirroring `learning`.
- Better: embed what the panel needs **into the question at generation time**. A blank `Question` carries its `sentence: { before, after, translation }`. For standard questions, resolve the example at generation time too (`example?: {...}`) rather than looking it up at render. Then the panel is a pure function of `question` and never touches the cache. This removes the race entirely and also simplifies testing.
- The panel must not call `resolveVerbs()`. (`OfflinePill` does so only for the setup screen where there is no snapshot; do not copy that pattern.)
- Where a new field is added to the shared `Question` type, make it optional and discriminate with a `type` field (`"standard" | "fill_in_the_blank"`) defaulting to standard so old fixtures and tests compile.

**Detection:** Test that mutating the module cache after `startQuiz` does not change `session` content. Review: grep for `resolveVerbs` imports outside `source.ts`, the store, `OfflinePill`, `_layout`.

**Phase:** P-Schema (store snapshot), P-Engine (embed sentence into question).

---

### Pitfall 6: `POST /feedback` contract drift
**What goes wrong:** Adding a question type tempts adding `questionType` (or `sentence`) to the feedback payload. The backend's Zod schema may be `.strict()` (unverified), in which case unknown keys cause `400` and legitimate reports silently fail with a `validation-error` state. Alternatively, a blank question sends `correctAnswer`/`selectedAnswer` fine but the backend cannot tell it was a blank, so report triage loses context.

Also `feedbackPayloadSchema` requires `selectedAnswer: z.string().min(1)`. quiz.tsx passes `lockedChoice ?? ""`; that is safe only because the report button is hidden until locked. Do not change that gating.

**Prevention:**
- Do not add any field to the payload in this milestone (the brief says no `questionType`). `buildFeedbackPayload` and `feedbackPayloadSchema` stay unchanged. Add a test that asserts the payload key set equals the locked eight keys (`message, verb, tense, subject, correctAnswer, selectedAnswer, appVersion, platform`), so drift fails CI.
- If triage context is needed, put it in the free-text `message` prefix (for example "[fill-in-the-blank] reason...") using the existing builder. Message is free text with only `min(1)`, so it is contract-safe. Decide this with the user; it is optional and low risk.
- Do not include the sentence text in the payload. `correctAnswer` is still the dataset form, so existing backend validation holds.
- `tense`/`subject` literals still come from `TENSES`/`SUBJECTS`; blank questions reuse the same triple, so no new enum values.
- Cross-repo: if later a `questionType` field is wanted, it requires the backend to accept it first (`get_cross_repo_warnings`). Out of scope here.

**Detection:** Payload key-set test; contract-fixture test already in `__tests__/contract-fixture.test.ts` should keep passing.

**Phase:** P-Wire (do not touch payload; add key-set test), P-Test.

---

### Pitfall 7: Treating the example panel as a replacement for the wrong-answer explanation, breaking the flow
**What goes wrong:** On a wrong answer the screen already shows `ExplanationPanel` between choices and Next. Adding the example panel for **every** answer (correct or wrong) means a wrong answer shows two stacked panels. Common mistakes: both panels push Next off-screen on iPhone SE (4.7-inch, 667pt height); the `Next` button is rendered after content inside a `ScrollView`, so with Dynamic Type at AX sizes the learner must scroll to find Continue; the `opacity: 0` hidden Next button still occupies space, so layout jumps when it appears (existing behaviour, but the added panel makes the jump bigger); ScrollView does not auto-scroll to the revealed panel, so the new content is below the fold and learners miss it.

**Prevention:**
- Order after lock: example panel first (it is the primary new value and applies to all answers), then the explanation (wrong only), then Next. Or merge both into one container with two sections so spacing is consistent.
- Make Next reachable: either pin Next outside the `ScrollView` (footer with `insets.bottom` padding) or `scrollToEnd`/`scrollTo` the panel when `lockedChoice` changes using a ref in an event handler (not render; React Compiler rule, Pitfall 10). A pinned footer is the more robust fix and removes the `opacity: 0` placeholder jump.
- All text must scale: do not set fixed `height` on panels; use `minHeight`. Do not set `numberOfLines` on the sentence or translation. Do not disable `allowFontScaling`. Keep `maxFontSizeMultiplier` unset on the sentence (it is learning content), but consider capping chrome (pill, progress) at about 1.3 so the sentence has room.
- Long translations wrap; test with the longest backend sentence at the largest accessibility size.
- Manual test matrix: iPhone SE (3rd gen) simulator at default and at the largest accessibility text size, wrong-answer state on a blank question with the longest sentence. Check that Next and the content are reachable by scrolling and that nothing is clipped.
- Behaviour when `sentence` is missing for a standard question: render **nothing** (no empty panel, no placeholder text), exactly like `explanation && ...`.

**Detection:** Visual regression is manual (no testing-library). Add a checklist item to the phase verification.

**Phase:** P-Panel (layout), P-Wire (Next placement).

---

## Moderate Pitfalls

### Pitfall 8: Highlight conveyed by colour only, and nested `Text` accessibility
**What goes wrong:** The highlighted form is bold/coloured only. Colour-blind users or the "differentiate without colour" setting lose it. Also, nesting `<Text>` for the highlight span: VoiceOver reads nested Text as one element (good) but styling leaks (inherited `fontWeight`/colour) and an `onPress` on a nested span changes semantics. A `backgroundColor` on nested Text renders per-line fragments and ignores `borderRadius` on iOS.

**Prevention:**
- Use at least two cues: `fontWeight` bold **and** underline (`textDecorationLine: "underline"`) in addition to a token colour. Define a `highlight` style in `src/theme/tokens.ts` (and update `src/theme/tokens.test.ts` deliberately; no inline hex).
- Structure: one outer `Text` (the sentence) containing `before`, a nested `Text` for the form, and `after` as plain strings. Do not make three sibling Texts in a row `View` (it breaks wrapping and reading order).
- Give the outer `Text` an explicit `accessibilityLabel` that spells the full sentence and says which part: for example "Example: Eu falo português. The verb form is falo." Otherwise VoiceOver reads it fine but gives no indication of which word is the answer. Keep the label built by a pure function (`buildExampleA11yLabel`) so it is unit-testable.
- Check that the translation is a separate `Text` so VoiceOver can move between Portuguese and English; set `accessibilityLanguage` (iOS prop on Text, `"pt-PT"` for the Portuguese sentence, `"en"` for the translation) so VoiceOver uses the correct voice. Without it, VoiceOver reads Portuguese with the English voice, which is unintelligible. (RN supports `accessibilityLanguage` on iOS; confirm in docs for RN 0.86 before relying on it, MEDIUM-LOW confidence.)
- Do not use pure color for choice feedback either; existing `resolveChoiceStyle` already relies on colour for correct/wrong. If choices are touched, consider adding a text/icon cue ("Correct"/"Your answer"), but that is a separate improvement, flagged only.

**Phase:** P-Panel.

---

### Pitfall 9: VoiceOver reads the blank as "underscore underscore"
**What goes wrong:** The blank stem `Eu _____ português.` is read as "Eu underscore underscore underscore underscore underscore português" (or silently skipped, depending on punctuation settings).

**Prevention:**
- Render the visual blank with underscores or an underlined placeholder, but set `accessibilityLabel` on the stem `Text` to a natural form: "Eu, blank, português." Use the word "blank" with commas for pauses. Build it from `before` + ", blank, " + `after` via a pure helper (`buildBlankA11yLabel`) and unit-test it.
- Prefer rendering the blank as an inline nested `Text` with a fixed-length underline or a few non-breaking underscores, and mark the nested part `accessible={false}`/rely on the parent label. Verify on a real device with VoiceOver; the simulator Accessibility Inspector is a fallback. This is untestable in Jest; add to the manual checklist.
- After locking, update the label to the completed sentence so VoiceOver users hear the result; the post-answer panel gets focus announcements via `AccessibilityInfo.announceForAccessibility` (call from the event handler that locks the answer, not in render).
- Choices are `Pressable`s with no `accessibilityRole` today (CONVENTIONS flags a11y as sparse). Add `accessibilityRole="button"` and `accessibilityState={{ selected, disabled }}` to choices while editing this block, since blank questions rely on them more.

**Phase:** P-Panel (labels), P-Test (pure label helpers), manual device check in verification.

---

### Pitfall 10: React Compiler rule violations in new UI code
**What goes wrong:** React Compiler (`experiments.reactCompiler: true`) lints refs read/written during render and mutation of props/state. New code for scroll-to-panel or "did the answer just lock" commonly does `ref.current.scrollTo(...)` during render, or `useRef` to track previous `lockedChoice`. The repo already documents this in `ReportFeedbackModal`.

**Prevention:**
- Do scroll side effects in the event handler that calls `selectAnswer`, or in `useEffect` keyed by `lockedChoice`, never in render.
- "Adjust state when a prop changes" pattern with `useState`, not `useRef`, if prior value tracking is needed.
- Build derived structures (segments of the sentence, a11y labels, highlight spans) with pure functions in `src/quiz/` or `src/learning/` and call them in render; do not mutate arrays (`choices.sort()` mutates; use the copy-returning `shuffle`).
- Do not memoize manually with `useMemo` "for performance"; the compiler does it. Keep `npm run lint` clean; do not add `eslint-disable` without a comment.
- The existing `beforeRemove` effect already has a disable; do not extend it to new effects.

**Phase:** P-Panel / P-Wire; enforced by lint in P-Test.

---

### Pitfall 11: Scoring and share regressions
**What goes wrong:**
- `score(session, answers)` assumes each answer string compares to `questions[i].correctAnswer`. If blank questions store a different shape (index instead of string, or an object), scoring and `resolveChoiceStyle` break. If `answers` ever holds the displayed sentence, equality fails.
- `buildShareMessage` likely says "X/10" and lists tenses; adding "fill-in-the-blank" wording, or per-type breakdowns, risks changing a tested string. Equal scoring is a requirement: no weighting.
- Results page "Try Again" calls `startQuiz(filters)`; the new `sentences` snapshot must be re-read there (it goes through the same store action, so fine) but the previous session's blank assignment must not persist.
- `key={choice}` assumes unique choices; blank must guarantee 4 distinct strings (Pitfall 1), or React key collisions cause duplicate/missing rows.

**Prevention:**
- Keep `answers: (string | null)[]` storing the chosen dataset string for both types. Keep `Question.choices: string[]` and `correctAnswer: string`. Add only optional fields (`type`, `sentence`).
- Do not change `buildShareMessage` output in this milestone. Add a test pinning the existing output for a mixed session to prove it is unchanged.
- Golden test: scoring a session with 5 blank + 5 standard answered all-correct yields 10/10; with all blank wrong yields 5/10.

**Phase:** P-Wire, P-Test.

---

### Pitfall 12: Schema strictness and parse failure behaviour for `sentences`
**What goes wrong:** One malformed entry makes the whole `sentences` block fail Zod parsing and silently removes all example sentences (or, worse, makes `fetchRemoteVerbs` throw and drops the whole remote dataset to local fallback, regressing v1.1 behaviour). Conversely, parsing with an overly strict schema (`.strict()`) breaks when the backend adds fields (`id`, `reviewed`, `register`). Also, deep nested `z.record(z.record(z.record(...)))` keyed by enum strings gives `Partial` typing and `noUncheckedIndexedAccess` forces `?.` everywhere.

**Prevention:**
- Mirror the `learning` convention: `SentencesSchema.safeParse(payload.sentences)`; on failure `sentences` is `undefined`; never fail the verb dataset.
- Prefer per-entry leniency: parse the container as `z.record(z.string(), z.unknown())`, then `safeParse` each leaf and drop invalid leaves, so one bad sentence loses one sentence, not all. Keep unknown extra keys allowed (Zod 4 default strips; do not use `.strict()`).
- Leaf rules: `before`, `after`: strings (empty `before` is valid for sentence-initial blank; `after` may be `"."`); `translation`: non-empty string; NFC check (Pitfall 3).
- Use a lookup helper `getSentence(sentences, verb, tense, subject): Sentence | undefined` as the only access path; all `undefined` handling lives there.
- Keep the schema in `src/sentences/schema.ts` + `types.ts` (single-word folder, per conventions) with `z.infer` types.
- Unknown tense/subject keys in the payload are ignored, not errors.

**Detection:** Tests: block with one bad leaf keeps others; `sentences` missing, `null`, or `[]` -> `undefined`; extra keys tolerated.

**Phase:** P-Schema.

---

### Pitfall 13: Test seams without testing-library
**What goes wrong:** New logic gets embedded in `app/quiz.tsx` (inline ternaries for panel text, a11y label strings, blank rendering) and cannot be tested; or tests mock modules instead of using injection; or tests depend on `Math.random`.

**Prevention:**
- Extract pure functions into framework-free modules, one test file per module in `__tests__/`: `quiz-blank.test.ts` (`buildBlankQuestion`, `pickBlankDistractors`, mixing/assignment), `sentences-schema.test.ts`, `sentences-lookup.test.ts`, `quiz-example.test.ts` (`buildSentenceSegments` returning `{ before, form, after }` and a11y label helpers).
- Follow the injection convention: `generate(options, random = Math.random, verbs = localVerbs, sentences?: Sentences)` as a trailing parameter so existing 3-arg tests still pass. Do not reorder parameters.
- Panel component takes already-computed props (`segments`, `translation`) so it has no logic to test; keep rendering code trivial.
- Fixture: add a small `__tests__/fixtures/content-verbs-v1.2.sample.json` with a `sentences` block copied from the real backend response (contract fixture, as v0.4 did) so schema drift fails CI.
- Deterministic RNG helper already exists in `quiz-random`/`quiz-engine` tests; reuse it. Include a seeded-property loop (1,000 iterations) for the invariants in Pitfalls 1, 2, 4.
- Add a `src/theme/tokens.test.ts` update for any new token.
- Components cannot be rendered in Jest here; verification of layout, VoiceOver, Dynamic Type is a manual device checklist item per phase.

**Phase:** P-Test (and test files authored alongside each earlier phase).

---

## Minor Pitfalls

### Pitfall 14: `Question` type widening breaks existing call sites
**What goes wrong:** Making `Question` a discriminated union forces every consumer (`choiceStyle`, `labels`, `explain.selectExplanation`, share) to narrow. TypeScript strict errors cascade.
**Prevention:** Single `Question` interface with `type?: "standard" | "fill_in_the_blank"` and `sentence?: Sentence`; add a tiny `isBlank(q)` helper. Revisit a true union only if a third type arrives.
**Phase:** P-Engine.

### Pitfall 15: Explanation logic mismatch on blank questions
**What goes wrong:** `selectExplanation(currentVerb, lockedChoice, question, learning)` classifies the wrong form relative to the correct one using `formIndex`. It works the same for blank because choices are dataset forms, but if blank distractors come from other verbs (Tier 3) the classifier may return `undefined` or a misleading template.
**Prevention:** Run the existing explain tests with blank-generated questions; prefer same-verb distractors (Pitfall 1) which the classifier handles.
**Phase:** P-Engine / P-Test.

### Pitfall 16: Offline pill semantics
**What goes wrong:** Learners on local fallback never see example sentences and the `OfflinePill` ("Using saved content") reads as the only explanation. Do not add a second banner. Keep the pill text unchanged; its meaning now implicitly includes "no examples".
**Prevention:** No new UI for the offline case. Optionally update the pill's accessibility hint only if the user asks.
**Phase:** P-Wire (do nothing, record as a decision).

### Pitfall 17: Latency/size of the `/content/verbs` payload
**What goes wrong:** The `sentences` block can add significant bytes (backend estimate: up to 1,200 slots), pushing the 15 s `TIMEOUT_MS` budget on slow networks and causing local fallback more often, which silently removes both features and `learning`.
**Prevention:** Measure the real payload size and time on throttled network once the backend ships it; if size is large, flag to the backend (ETag/gzip) rather than raising `TIMEOUT_MS`. Do not parse the block synchronously on the JS thread in a way that blocks the first render: parsing happens inside `resolve()` before the quiz starts, which is acceptable at this size, but time it with `console`-free measurement in a dev script such as `scripts/preflight.ts`.
**Phase:** P-Schema (measure), backend coordination.

### Pitfall 18: Duplicate-key and layout of long choices
**What goes wrong:** Option strings like `comeríamos`/`falaríamos` are fine, but at AX Dynamic Type sizes a 44pt `minHeight` choice with `justifyContent: center` clips if `height` were fixed. It is `minHeight`, so it grows; keep it that way when restyling choices for blank questions.
**Prevention:** No fixed heights in new styles.
**Phase:** P-Panel.

---

## Phase-Specific Warnings

| Phase Topic | Likely Pitfall | Mitigation |
|-------------|----------------|------------|
| P-Schema: sentences schema + parse | One bad leaf kills all sentences; strict schema breaks on new backend keys; NFD text; missing space contract | Per-leaf `safeParse`, tolerant of extra keys, NFC refine, confirm spacing with first real payload, contract fixture |
| P-Schema: store snapshot | Sentences read live from cache; refresh swaps content mid-quiz | Snapshot in `startQuiz`, embed sentence into `Question` at generation, panel never calls `resolveVerbs` |
| P-Engine: blank generation | Duplicate/ambiguous options; reuse of `pickDistractors` Tier 2/3; leak via sentence containing form | Dedicated distractor fn, same-tense-first, 4-distinct assertion, token-level leak check, one blank per verb |
| P-Engine: 5+5 mixing | `InsufficientVerbsError` regression or fewer than 5 blanks | Standard sampling untouched; `k = min(5, eligible)`; random type positions; golden test with `sentences` undefined |
| P-Panel: example panel + highlight | Colour-only highlight; panel stacking on SE; Dynamic Type clipping | Bold + underline + token colour; fixed Next footer or auto-scroll via handler; `minHeight` only; device matrix |
| P-Panel: a11y | "underscore underscore"; wrong TTS language; unlabeled highlight | Pure a11y label helpers, `accessibilityLanguage`, announce on lock; manual VoiceOver pass |
| P-Wire: quiz screen | Translation shown pre-answer; payload gets new field; Next off-screen | Gate panel on `lockedChoice`; payload key-set test; layout checklist |
| P-Wire: results/share | Scoring/share string drift | Pin share output; all-correct/all-wrong golden tests |
| P-Test: verification | No component tests; layout/a11y unverified | Pure-function extraction, fixtures, seeded property loops, manual device checklist (SE + largest text + VoiceOver) |
| Backend (cross-repo, out of scope here) | Cue lexicon ambiguity, BR leakage in sentences | Owned by backend research; mobile compensates by showing tense/subject and offering Report |

## Open items needing confirmation
- Does `before` include trailing space and `after` leading punctuation/space? (affects Pitfall 3 and rendering). Verify on first real payload.
- Is backend `POST /feedback` strict about unknown keys? (LOW; we avoid the question by sending nothing new.)
- Should blank be shown the tense/subject meta row? Recommended yes (Pitfall 1), but this is a product decision to confirm with the user.
- RN 0.86 support and behaviour of `accessibilityLanguage` on `Text`; verify in docs/device.
- Real payload size for `sentences` against the 15 s budget.

## Sources
- `/Users/avi/portuguese-verb/portuguese-verb-mobile/src/quiz/engine.ts` (distractor tiers, `sampleTriples` throw behaviour) (HIGH)
- `/Users/avi/portuguese-verb/portuguese-verb-mobile/app/quiz.tsx` (screen structure, hidden Next, report gating, `key={choice}`) (HIGH)
- `/Users/avi/portuguese-verb/portuguese-verb-mobile/src/feedback/schema.ts` (locked 8-field payload) (HIGH)
- `/Users/avi/portuguese-verb/portuguese-verb-mobile/.planning/codebase/CONVENTIONS.md`, `ARCHITECTURE.md` (no-normalize rule, snapshot pattern, React Compiler rules, test conventions) (HIGH)
- `/Users/avi/portuguese-verb/portuguese-verb-backend/.planning/research/PITFALLS.md` (tie statistics, cue lexicons, cloze ambiguity, ties of 544/1,200 slots) (MEDIUM-HIGH, measured by the backend researcher)
- Portuguese grammar knowledge for PT-PT forms and ties (MEDIUM, not re-verified this session)
- React Native / iOS accessibility and Dynamic Type behaviour from general knowledge (MEDIUM-LOW, not re-verified this session)
