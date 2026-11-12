# Requirements: Lafa — Milestone v1.2 Quiz Learning Improvements (mobile)

**Defined:** 2026-11-04
**Core Value:** A learner can open the app, pick what to practice, complete a 10-question conjugation quiz entirely offline, and see an accurate score.
**Source:** Lafa Sprint PRD "Quiz Learning Improvements" (2026-11-04). Mobile front end only. The sentence content is authored, validated and served by the backend v1.2 (`../portuguese-verb-backend`, milestone "Quiz Learning Improvements (backend)").
**Backend contract (fixed by backend research D1/D2):** optional top-level `sentences` on `GET /content/verbs` = `{ version: 1, verbs: Record<verb, Partial<Record<Tense, Partial<Record<Subject, { before, after, translation }>>>>> }`, sparse; displayed sentence = `before + form + after`.
**Kickoff decisions:**
- No bundled sentences: offline or missing sentences gives a standard-only quiz with no example panel.
- `POST /events` per-type scores are deferred.
- The blank hint line shows verb (translation) · tense · subject.
- The "Next" label stays.
- Research: `.planning/research/SUMMARY.md`.

## v1.2 Requirements

### SENT — Sentence content plumbing

- [x] **SENT-01**: The app parses the optional `sentences` block from `GET /content/verbs` one slot at a time.
  - The envelope must be an object with `version: 1`.
  - Invalid slots, non-NFC slots and unknown verb/tense/subject keys are dropped. Extra fields are allowed.
  - A malformed or missing block yields `undefined`. It never fails or throws for the verb dataset or `learning`.
  - This is a deliberate per-slot departure from `LearningContentSchema`'s all-or-nothing parse, and the schema file must document it.
- [x] **SENT-02**: Sentences are carried through both remote result sites in `src/dataset/source.ts`: `resolve()` and `refreshInBackground()`. They are `undefined` on the local fallback.
- [x] **SENT-03**: `startQuiz` snapshots the sentences so a background refresh cannot change them mid-quiz, and `reset()` clears them. Embedding each question's own sentence at generation time ships in Phase 41 together with the `Question` union (split decided in Phase 40 discussion, 2026-11-07).
- [x] **SENT-04**: The backend contract fixture `contracts/content-verbs-v1.2.sample.json` (including `sentences`) is copied byte-for-byte from backend commit `7a97fe1` or later. `cmp` passes against the backend's fixture file, and the source commit is recorded. Live parity is semantic (parse both, deep-equal), because live JSON is compact and the fixture is pretty-printed. Contract tests are data-driven and never assume full (1,200-slot) coverage; sparse cases come from trimmed copies of the fixture.
- [x] **SENT-05**: The live payload's size and fetch time versus the 15s content `TIMEOUT_MS` are recorded, citing the backend's v1.2 Phase 35 measurement (about 261 KB raw, about 39 KB br on the wire, warm p95 ≤ 160 ms), with an optional quick re-check. No gzip/ETag coordination is needed: the budget is not at risk.

### QMIX — Question generation and mix

- [x] **QMIX-01**: When sentences are available, a quiz has 10 questions: up to 5 `fill_in_the_blank` and the rest standard, in random order. "5 blanks" is a target, not a guarantee.
- [x] **QMIX-02**: Fill-in-the-blank questions respect the selected tenses and verb mode, exactly as standard questions do.
- [x] **QMIX-03**: Degradation:
  - With `sentences` undefined, the quiz output is identical to today's (golden test, same RNG consumption).
  - With fewer than 5 eligible slots, standard questions fill the remainder.
  - No new error states are introduced. `InsufficientVerbsError` semantics are unchanged.
  - No triple appears twice.
- [x] **QMIX-04**: Each blank question has exactly 4 distinct options, exactly one of which is correct.
  - Distractors come from the same verb: same tense with other subjects first, then other tenses (preterite/imperfect pair first).
  - A distractor that is also valid for the slot is rejected (`formIndex` guard).
  - A slot is ineligible if 4 distinct same-verb options can't be built, or if `before`/`after` contains the correct form as a whole token.
- [x] **QMIX-05**: Generation prefers at most one fill-in-the-blank question per verb per quiz. This is a preference: it may be relaxed to reach the blank target.
- [x] **QMIX-06**: Both question types count equally toward the score. `score()`, share text and the Results screen are unchanged, and pinned by tests.

### EXMP — Example sentence after every answer

- [x] **EXMP-01**: After answering any question with a sentence (standard or blank, correct or incorrect), the user sees:
  - the PT-PT example sentence, with the correct form highlighted by bold and underline (not colour alone);
  - the English translation below the sentence.
- [x] **EXMP-02**: The highlighted form is always taken from the dataset's `conjugations[tense][subject]` for the question, never from sentence text. `before`/`after` are rendered untrimmed and unnormalised.
- [x] **EXMP-03**: Wrong answers show, in order: a text verdict with the correct form, the example panel, then the existing `ExplanationPanel` (when available). Correct answers show the verdict and the example panel.
- [x] **EXMP-04**: A text verdict ("Correct!" / "Incorrect") is shown using the success/error tokens, so correctness is never conveyed by colour alone.
- [x] **EXMP-05**: The "Next" button (label unchanged) is pinned in a footer outside the scroll area with safe-area padding, so it is always reachable. The revealed panel is scrolled into view from the event handler, not during render.
- [x] **EXMP-06**: Translations never appear before the user answers, on either question type.
- [x] **EXMP-07**: A question without a sentence shows no example panel and leaves no empty gap. The layout matches today's for that question.

### BLANK — Fill-in-the-blank UI

- [x] **BLANK-01**: A blank question shows:
  - the heading "Complete the sentence";
  - the sentence with exactly one visible blank, which wraps on small screens;
  - the hint line `<infinitive> (<translation>) · <tense label> · <subject label>`.
- [x] **BLANK-02**: After answering, the blank is replaced by the completed sentence with the correct form highlighted, plus the translation. It uses the same shared feedback layout as standard questions.
- [x] **BLANK-03**: "Report a problem" works on blank questions. The `POST /feedback` payload keeps exactly its 8 locked keys, pinned by a key-set test. No `questionType` field is sent.

### A11Y — Accessibility

- [x] **A11Y-01**: VoiceOver reads the blank as "blank", never as underscores, and never speaks the answer before it is given. Labels come from pure, unit-tested helpers.
- [x] **A11Y-02**: Answer choices expose `accessibilityRole="button"`, a label, and their selected/disabled state.
- [x] **A11Y-03**: After answering, VoiceOver announces the result and the correct form (`AccessibilityInfo.announceForAccessibility`, called from the event handler).
- [x] **A11Y-04**: With Dynamic Type at the largest size, sentence, translation, verdict and panels scale and wrap without clipping on the smallest supported iPhone, and "Next" stays reachable.
- [ ] **A11Y-05**: The Portuguese sentence is tagged `pt-PT` and the English translation `en` (`accessibilityLanguage`), verified with VoiceOver on a real device. If RN 0.86 doesn't honour the tag, that is documented.

### REL — Verification and release

- [x] **REL-01**: `npm test`, `npm run typecheck`, `npm run lint` and `npm run validate-brand` all pass.
- [x] **REL-02**: Real-device checks on the TestFlight build pass across supported iPhone sizes, including the smallest:
  - online 5+5 mix and the example panel on both question types;
  - offline fallback giving a standard-only quiz with no panel;
  - quiz feedback 201 from a blank question;
  - Results and share unchanged;
  - VoiceOver and largest Dynamic Type.
- [x] **REL-03**: Lafa 1.1.0 is built with EAS production (remote autoIncrement), submitted, and released on the App Store once the backend serves the sentence set. Build number, dates and status strings are recorded verbatim in `store/submission-log.md`.
- [x] **REL-04**: A hand-off entry is appended to `../portuguese-verb-backend/docs/mobile-handoff.md` covering:
  - the spacing/join contract as consumed;
  - the authoring cues mobile relies on: explicit subject and time cues, no sentence-initial blanks, no repeated form, NFC;
  - the measured payload result;
  - a release status line.

## Future Requirements

- `POST /events` per-question-type score fields (blank vs standard accuracy, PRD success metric). Tied to backlog 999.1 (analytics).
- Question type and sentence text in the "Report a problem" free-text `message` (contract-safe prefix).
- Rename "Next" to "Continue" (PRD wording). This requires retaking App Store screenshots.
- Revisit the blank hint line (drop the subject label when sentence cues prove sufficient) after reviewing real sentences.

## Out of Scope

| Item | Reason |
|------|--------|
| Bundled/offline sentence copy | Kickoff decision: single source in the backend; offline degrades to standard-only, like `learning` |
| Backend sentence authoring, validation, serving | Owned by `portuguese-verb-backend` v1.2 |
| Free-text typed answers | PRD out of scope (also deferred v2 `PROG-01`) |
| Audio pronunciation / TTS | PRD out of scope |
| AI-generated explanations | PRD out of scope |
| Difficulty levels / question-type selector | PRD out of scope |
| Changes to quiz length or scoring | PRD out of scope; 10 questions, equal scoring |
| Spaced repetition / personalisation | PRD out of scope (deferred v2 `PROG-03`) |
| New `POST /feedback` fields | Locked cross-repo contract |
| Showing the translation before answering | Answer-leak risk (research anti-feature) |
| Mobile-side rewriting/normalising of sentence text | Dataset strings are kept byte-for-byte (CONVENTIONS) |

## Traceability

| Requirement | Phase | Status |
|-------------|-------|--------|
| SENT-01 | Phase 40 | Complete |
| SENT-02 | Phase 40 | Complete |
| SENT-03 | Phase 40 | Complete |
| SENT-04 | Phase 40 | Complete |
| SENT-05 | Phase 40 | Complete |
| QMIX-01 | Phase 41 | Complete |
| QMIX-02 | Phase 41 | Complete |
| QMIX-03 | Phase 41 | Complete |
| QMIX-04 | Phase 41 | Complete |
| QMIX-05 | Phase 41 | Complete |
| QMIX-06 | Phase 41 | Complete |
| EXMP-01 | Phase 42 | Complete |
| EXMP-02 | Phase 42 | Complete |
| EXMP-03 | Phase 42 | Complete |
| EXMP-04 | Phase 42 | Complete |
| EXMP-05 | Phase 42 | Complete |
| EXMP-06 | Phase 42 | Complete |
| EXMP-07 | Phase 42 | Complete |
| BLANK-01 | Phase 43 | Complete |
| BLANK-02 | Phase 43 | Complete |
| BLANK-03 | Phase 43 | Complete |
| A11Y-01 | Phase 43 | Complete |
| A11Y-02 | Phase 42 | Complete |
| A11Y-03 | Phase 42 | Complete |
| A11Y-04 | Phase 42 | Complete |
| A11Y-05 | Phase 43 | Pending |
| REL-01 | Phase 44 | Complete |
| REL-02 | Phase 44 | Complete |
| REL-03 | Phase 44 | Complete |
| REL-04 | Phase 44 | Complete |

**Coverage:**
- v1.2 requirements: 30 total
- Mapped to phases: 30
- Unmapped: 0

---
*Requirements defined: 2026-11-04*
