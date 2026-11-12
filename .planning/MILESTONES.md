# Milestones

## v1.2 Quiz Learning Improvements (Shipped: 2026-11-12)

**Phases completed:** 5 phases (40-44), 29 plans, 29/30 requirements
**Timeline:** 2026-11-08 → 2026-11-12 · 191 commits · app/src/tests: 40 files, +21,217/−284 (most of the insertions are the v1.2 contract fixture)
**Audit:** gaps_found. 29/30 requirements, 13/13 integration links and 5/5 flows met. The one gap, A11Y-05 (VoiceOver language tagging on a real device), was accepted at close (see `milestones/v1.2-MILESTONE-AUDIT.md`)

**Delivered:** Lafa 1.1.0 is live on the App Store (US + pt, 2026-11-12T20:29:26Z). After every answer it shows a real European Portuguese example sentence with an English translation, and each quiz mixes in fill-in-the-blank questions.

**Key accomplishments:**

- Parsed and validated the optional `sentences` block from `GET /content/verbs` one slot at a time, failing closed. It is carried through `resolve()` and `refreshInBackground()` and snapshotted at `startQuiz`, so a refresh can't change content mid-quiz. The v1.2 backend contract fixture is pinned by sha256 (Phase 40).
- Added the `fill_in_the_blank` question type and the 5+5 mix, which respects the tense and verb-mode filters. It has 4 distinct options with exactly one correct, prefers one blank per verb, degrades to 10 standard questions without sentences, and leaves scoring and sharing unchanged (Phase 41).
- Built the shared feedback layout: a text verdict ("Correct!" / "Incorrect"), an `ExamplePanel` with the highlighted form and translation, the existing explanation, a pinned Next footer with reveal scroll, and a VoiceOver result announcement (Phase 42).
- Built the fill-in-the-blank UI: `BlankSentenceCard`, a hint line, unit-tested VoiceOver blank labels, and Report a problem on blanks with exactly the 8 locked `POST /feedback` keys (Phase 43).
- Hardened and released 1.1.0. Gates are green (515 tests), and REL-02 device checks passed on an iPhone 14 Pro. A largest-Dynamic-Type failure on Setup/Results was closed with a `ScrollView` (build 10). Build 10 was submitted with 6.3" screenshots recaptured for the new iOS 27 App Store Connect slot, reached Ready for Distribution, and hand-off lines 1-2 were committed to the backend (Phase 44).

**Known gaps (accepted at close):**

- A11Y-05: `pt-PT` / `en` `accessibilityLanguage` tags are in code but were never verified with VoiceOver on a real device. 43-HUMAN-UAT items 1-2 and REL-02e were deferred by the developer.

**Accepted debt carried forward:**

- Phase 40 Nyquist validation is still in draft. The 40-REVIEW info items are open.
- 41 WR-02: blank leak-check tokenization is not hardened for hyphenated, multi-token or NFD forms.
- No test covers blank questions with remote `learning` explanations. The store's `sentences` snapshot field has no reader outside the tests.
- Release: the smallest-size check was simulator-only, the phased-rollout state was unconfirmed after release, the backend repo is 3 commits ahead of origin and unpushed (D-17), and the optional App Store header/search creative asset was not provided.

**Known deferred items at close:** 2 (see STATE.md Deferred Items). Phase 43 verification is `human_needed` (A11Y-05). Quick task `260816-k8y` was a false positive again (completed 2026-08-16, `b537116`).

---

## v1.1 Frankfurt API Cutover (Shipped: 2026-10-14)

**Phases completed:** 4 phases (36-39), 11 plans, 28 tasks, 22/22 requirements
**Timeline:** 2026-10-11 → 2026-10-14 · 86 commits · app/src/scripts/tests/config: 22 files, +576/−92
**Audit:** tech_debt. 22/22 requirements, 22/22 integration links and 4/4 flows met, no blockers; non-blocking debt accepted (see `milestones/v1.1-MILESTONE-AUDIT.md`)

**Delivered:** Lafa 1.0.1 is live on the App Store talking only to the Frankfurt API, and the backend has a dated go-ahead for deleting Oregon.

**Key accomplishments:**

- Moved every app request to `https://portuguese-verb-api-fra.onrender.com` through one `API_BASE_URL` constant in `src/config/api.ts`. Content fetch now times out at 15s and both feedback POSTs at 45s, sized for Render cold boots. A Jest guard fails if the Oregon host reappears in code or config, and the live preflight passed 4/4 against Frankfurt (Phase 36).
- Built Lafa 1.0.1 (build 8) on EAS and installed it from TestFlight on an iPhone 14 Pro. A real-device E2E passed 4/4: content and both feedback paths reached Frankfurt, and airplane mode fell back to bundled content (Phase 37).
- Told the backend that 1.0.1 was on TestFlight (HAND-01), so its Oregon-deletion clock could start (Phase 37).
- Submitted 1.0.1 to App Review with automatic release and phased release off. It went **Ready for Distribution** on 2026-10-12T15:08Z. HAND-02 then gave the backend the rule for deleting Oregon: once 1.0.1 is live and Oregon has had about 48h with no real requests, or on 2026-10-30, whichever comes first (Phase 38).
- Hardened `validate-brand`. It now checks pixel colour in all 6 brand PNGs and checks the Setup lockup crop against the measured bounding box, and it resolves paths from the repo root. Brand hex values moved to a shared `scripts/brand-colors.ts` (Phase 39).
- Corrected v1.0 doc debt: `ios.buildNumber` is now documented as ignored because EAS manages build numbers remotely, and stale summary and README text was fixed with dated corrections (Phase 39).

**Accepted debt carried forward:**

- A 45s feedback timeout during a Render cold boot can create a duplicate feedback row on Retry (NET-02, WR-02).
- Nyquist validation is missing or still in draft for Phases 36-39.
- 39-REVIEW info items IN-01..IN-04 were not fixed.

**Known deferred items at close:** 0. The open-artifact audit flagged quick task `260816-k8y`, but that was a false positive: its SUMMARY is `status: complete`.

---

## v1.0 Warm Brand Polish + App Store Submission Readiness (Shipped: 2026-10-11)

**Phases completed:** 6 phases (30-35), 16 plans, 29 tasks, 27/27 requirements
**Timeline:** 2026-08-16 → 2026-10-11 · 131 commits · app/src/scripts/tests: 8 files, +393/−73
**Audit:** tech_debt. 27/27 requirements and 8/8 integration links met, no blockers; 12 non-blocking debt items accepted (see `milestones/v1.0-MILESTONE-AUDIT.md`)

**Key accomplishments:**

- Closed the Node/npm drift that had recurred 3 times. Node 22.23.2 is pinned in `.nvmrc`, `engines.node` and `eas.json` `build.production.node`, the lockfile was regenerated clean, and real EAS production build #6 proved it. The EAS image's default is 22.23.1, so the `eas.json` pin is what enforces the match (Phase 30).
- Promoted the Warm Bold Mark to the official `assets/brand/lafa-icon.svg` with stable layer ids. The asset generator now selects layers by id (via `linkedom`), and all five brand PNGs were regenerated. The icon stays opaque, which was confirmed on the real `.ipa` in Phase 35 (Phase 31).
- Replaced the Setup screen's plain-text title with a branded lockup image, produced by the asset generator from a single SVG source (Phase 32).
- Added a `choicePressed` colour token so pressing and holding an answer no longer looks like a wrong answer. The correct/wrong colours for a submitted answer always win, and unit tests cover this (Phase 33).
- Extended `validate-brand` to check the lockup PNG as well (21/21 checks). It is proven to fail when the asset is missing (Phase 34).
- Submitted Lafa 1.0.0 (build #6) to App Store Connect with:
  - listing text, screenshots and a privacy label versioned in `store/`
  - Support and Privacy pages on GitHub Pages
  - a 4+ age rating and an export-compliance declaration
  The app was approved after a Guideline 2.1 info request and resubmission, and is now **Ready for Distribution** (Phase 35).

---

## v0.6 Lafa Branding + Expo Splash Cleanup (Shipped: 2026-08-16)

**Phases completed:** 5 phases, 8 plans, 14 requirements

**Key accomplishments:**

- Rebuilt the brand-asset generation pipeline around the single user-supplied `lafa-icon.svg` source, retiring all AI-concept SVGs and regenerating icon/favicon/splash/Android adaptive assets (Phase 25).
- Repointed `src/theme/tokens.ts` to the new 10-key Lafa brand palette (primary orange, deep orange, teal, ink, warm background, etc.), with `pressed`/`info` added as new alias keys and an exact `toEqual` test guarding it (Phase 26).
- Replaced the Expo-blue splash/adaptive-icon backgrounds with the warm Lafa canvas (`#FFF9F6`), locked light appearance, and themed the root layout's headers/status bar/runtime background — eliminating the unbranded flash after splash (Phase 27).
- Wired the new palette into every screen and shared component (Setup, Quiz, Results, both feedback modals, `OfflinePill`, `ExplanationPanel`), including pressed-state visuals on all primary-action buttons, with a zero-old-hex regression gate (Phase 28).
- Shipped `scripts/validate-brand.ts` as an automated, exit-code-carrying gate (config hex, PNG dimensions/alpha, generator source hygiene), fixed a `package.json`/lockfile drift blocking EAS builds, and got a dated developer sign-off on a real EAS preview build confirming the rebrand end-to-end (Phase 29).

---

## v0.5 iOS TestFlight Readiness (Shipped: 2026-07-25)

**Phases completed:** 5 phases, 11 plans, 19 tasks

**Key accomplishments:**

- Applied `expo install --fix`'s 7-package SDK 57 version realignment and pinned eas-cli@^21.1.0 with a local-resolving npm script, closing BUILD-01's clean-baseline requirement.
- Set the final iOS bundle identifier, bootstrapped eas.json via the EAS CLI, diagnosed and fixed a Node/npm-version lockfile mismatch that broke the first cloud build attempt, and confirmed a production iOS build reaches FINISHED status on EAS infrastructure — closing BUILD-02.
- Locked `app.json`'s release identity (bundle id, slug/scheme, build number) and confirmed via `eas project:info` that the existing EAS project registration still resolves, surfacing a real server-slug/local-slug mismatch (IDENT-04) rather than a research prediction gap.
- Confirmed no EAS dashboard mechanism exists to rename a project's slug — IDENT-04 closes with the mismatch explicitly documented and handed to Phase 24, not silently accepted or hidden.
- Node script rasterizes a 1024x1024 alpha-free app icon and a 228px transparent white splash glyph from the Lafa brand SVG using @resvg/resvg-js + sharp, with the source SVG kept byte-for-byte unmodified and committed to git as the pipeline's git-diffable baseline.
- Deleted the `assets/expo.icon/` Icon Composer bundle and its `ios.icon` app.json reference so the flat `expo.icon` PNG (`./assets/images/icon.png`) is the sole iOS app-icon source.
- Added an `ascAppId` placeholder to `eas.json`'s submit profile; confirmed EASCFG-01 and EASCFG-03 fields were already satisfied by Phase 20's bootstrap with no edit needed.
- Replaced effect-based form resets in both feedback modals with render-time `useState`-tracked previous-visible comparisons, eliminating both `react-hooks/set-state-in-effect` lint errors so `npm run lint` exits 0 project-wide.
- Ran the three operator-only release steps to their conclusion: cold-instance preflight passed, the first real production iOS build was built and submitted (surviving two blocking config bugs surfaced along the way), and an internal TestFlight tester confirmed install — completing the v0.5 milestone's terminal deliverable.

---

## v0.4 Backend v0.4 Contract Sync + Product Feedback (Shipped: 2026-07-22)

**Phases completed:** 3 phases, 7 plans, 4 tasks

**Key accomplishments:**

- Proved mobile's validateDataset, LearningContentSchema, and fetchRemoteVerbs all accept the real backend v0.4 content fixture (50 verbs + learning block) byte-for-byte, via a self-contained test fixture with zero cross-repo coupling at test time.
- Extended `selectExplanation` to interpolate selected-answer tense/subject labels (matches[0]-derived, omitted on tied-disagree) and append backend-authored tenseNotes/subjectHints as separate newline-joined lines, matching the backend v0.4 explanation template contract with zero signature changes and all existing fail-closed behavior intact.

---

## v0.3 Learning Quality Upgrade (Shipped: 2026-07-20)

**Phases completed:** 4 phases, 8 plans, 16 tasks

**Key accomplishments:**

- Replaced the boolean `includeIrregular` quiz-engine contract with a 3-way `VerbMode` union (`regular_only`/`mixed`/`irregular_only`), added a 3-branch pool filter in `generate()`, and covered all three modes plus the insufficient-pool path with new unit tests.
- Replaced the "Include irregular verbs" `Switch` on the Setup screen with a single-select 3-chip "Verb mode" row (Regular only/Mixed/Irregular only, default Regular only), wiring the selected `verbMode` into `startQuiz`.
- 3-tier pickDistractors strategy (same-verb wrong-subject → same-verb wrong-tense with preterite/imperfect pair prioritization → cross-verb same-conjugation-class preference) replacing the prior 2-tier same-verb/cross-verb fallback in src/quiz/engine.ts.
- Built a Zod-validated `learning`/`formIndex` parser (`src/learning/`) and a pure `selectExplanation` function that resolves a wrong answer's exact `{tense, subject}` slot to a backend-authored explanation template, fail-closed on any missing data.
- Wired explanations into the Quiz screen via a new `ExplanationPanel` component, fixing two pre-existing wiring gaps (`useQuizStore` discarding `learning`, `quiz.tsx` reading the bundled dataset instead of the session snapshot) along the way.
- All 14 v0.3 requirements verified end-to-end including on-device confirmation of the verb-mode chip UI and the explanation panel; 192/192 tests passing, 0 broken cross-phase flows.

---

## v0.2 Lafa Design System + Tense Label Refresh (Shipped: 2026-07-19)

**Phases completed:** 2 phases, 4 plans, 3 tasks

**Key accomplishments:**

- Displayed tense labels for preterite/imperfect changed to "Completed past"/"Imperfect past" with inline Portuguese grammar names, zero backend-contract impact

---

## v0.1 Online Quiz, Exit Flow & UI Polish (Shipped: 2026-07-17)

**Phases completed:** 5 phases, 13 plans, 16 tasks

**Key accomplishments:**

- `src/dataset/remote.ts`
- Opened an injection seam in `generate()` via an optional trailing `verbs` parameter (defaulting to the bundled dataset) and reconciled `querer.isIrregular` to `true`, keeping the full 123-test suite green throughout.
- The live backend's `GET /content/verbs` returns 50 verbs in the exact shape the app expects, verified by running the actual payload through `validateDataset()`.
- `useQuizStore.startQuiz()` is now async, awaits Phase 7's `resolveVerbs()`, and feeds the resolved snapshot into `generate()` so an in-progress quiz's questions are immune to any later background dataset refresh.
- Root layout now fires `prefetch()` once at app mount, and both quiz-start call sites (`app/index.tsx` Start, `app/results.tsx` Try Again) correctly `await` the now-async `startQuiz` before reading status, with a local `starting` flag keeping each button inert and labeled "Starting…" during the await.
- Native header "Exit" control and beforeRemove gesture guard added to app/quiz.tsx, both routed through one shared Alert.alert confirmation that calls the existing reset() before returning to Setup.
- All 8 manual verification checks passed on an iOS simulator — the exit flow built in 09-01 has no bypass path.
- 1. [Rule 4-adjacent, documented not auto-fixed] `headerTitle: ""` appears twice in `app/results.tsx`, not once
- Quiz screen (`app/quiz.tsx`) now draws all colors/spacing/radius/typography from `src/theme/tokens` and applies `useSafeAreaInsets().bottom` to its ScrollView content so the Next/Report buttons clear the iOS home indicator, while the existing titleless header, `headerLeft` Exit control, and `beforeRemove` exit guard remain untouched.
- Approved.
- Human-verified on a physical iPhone: "Using saved content" pill renders correctly on Setup, Quiz, and Results under a real Airplane Mode fallback, and is absent when the network is restored.

---

## v0.0 Offline Quiz MVP (Shipped: 2026-07-13)

**Phases completed:** 6 phases, 18 plans, 25 tasks

**Key accomplishments:**

- Expo Router + strict TypeScript + Zustand + jest-expo walking-skeleton app booting from a single root route, with a green two-test suite.
- Human-confirmed the Expo Router scaffold boots cleanly on the iOS Simulator via Expo Go — closing out ROADMAP Phase 1 SC-1's visual confirmation
- Typed Tense/Subject/Verb contracts, an exhaustive Zod validation harness (no z.record), and a 4-verb seed (falar/comer/partir/ser) with a green 5-case test suite proving completeness and backend enum reconciliation.
- Scaled the seeded 4-verb dataset to the full 50-verb European Portuguese target (37 regular / 13 irregular), applying the D-01/D-02 verb-selection mix and D-05 present-indicative irregularity criterion, with the count test tightened to exactly 50 and all validation green.
- User-verified 50-verb European Portuguese dataset for conjugation accuracy, one isIrregular flag corrected (querer)
- Established the Question/QuizSession/GenerateOptions type contracts and a deterministic, injectable-RNG Fisher-Yates shuffle utility that Wave 2's engine and scoring plans build against.
- Implemented `generate()` and its pure helpers (`sampleTriples`, `buildQuestion`, `pickDistractors`) that filter the dataset by tense/irregular toggle, sample 10 unique triples, and build fully-shuffled 4-choice questions — all deterministic under an injected RNG, proven by a 9-test TDD suite.
- Pure `score(session, answers)` function counting positional matches against `Question.correctAnswer`, returning `{ correct, total }` with `total` always equal to session length.
- Zustand quiz store state machine (idle/error/in-progress/completed) plus exhaustive Subject/Tense display labels and a pure D-10 share-message builder, all covered by plain Jest unit tests.
- Full setup-to-quiz-to-results user flow implemented as three Expo Router screens, each a thin renderer over the Plan 01 Zustand store and label/share helpers.
- Zod schema mirroring the locked backend `POST /feedback` contract, plus a pure `buildFeedbackPayload()` mapper — enum literals reused from `src/dataset/types.ts` with zero retyping risk.
- `submitFeedback(payload)` — the app's first outbound network call, POSTing to the live `POST /feedback` backend with a manual 90s `setTimeout` + `AbortController` timeout (not `AbortSignal.timeout`, unimplemented on Hermes) and status-branching into a `SubmitResult` discriminated union.
- The user-facing feedback vertical slice: a `ReportFeedbackModal` wired into the Quiz screen, letting a learner who has locked in an answer report a problem — reason picker, optional free text, inline spinner, success auto-dismiss, conditional Retry — entirely in modal-local state with zero `useQuizStore` coupling.
- Independently re-verified the live `POST /feedback` round-trip and on-device non-interruption behavior — fresh HTTP 201 against the real deployed backend, confirmed the quiz never freezes or loses progress during an in-flight submission.
- Independently re-derived all 1,200 conjugation cells (50 verbs × 4 tenses × 6 subjects) in `src/dataset/verbs.ts` from European Portuguese grammar rules and found zero discrepancies — a clean verification pass, with one classification observation flagged for user awareness.
- User confirmed zero discrepancies in the 50-verb dataset — no corrections applied, verbs.ts unchanged
- Confirmed the feedback flow degrades gracefully against a genuinely cold Render backend — 45-50s cold start, spinner held throughout, quiz stayed interactive, resolved to success
- Confirmed all three research-flagged edge cases (insufficient verbs, share-sheet cancellation, irregular-toggle mid-session) are handled cleanly — no code changes needed

---
