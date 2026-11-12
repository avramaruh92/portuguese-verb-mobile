# Project Retrospective

*A living document updated after each milestone. Lessons feed forward into future planning.*

## Milestone: v0.0 — Offline Quiz MVP

**Shipped:** 2026-07-13
**Phases:** 6 | **Plans:** 18 | **Sessions:** ~2 (bootstrap/planning + execution/audit)

### What Was Built
- Expo Router + strict TypeScript + Zustand + jest-expo walking-skeleton, human-confirmed on the iOS Simulator
- Full 50-verb European Portuguese dataset (37 regular / 13 irregular), typed, Zod-validated, human-reviewed once in Phase 2 and independently re-derived cell-by-cell again in Phase 6 (two full accuracy passes, zero discrepancies at the end)
- Pure, deterministic, fully unit-tested quiz generation + scoring engine (filtering, unique-triple sampling, distractor building, scoring)
- Complete Setup → Quiz → Results user flow across three Expo Router screens over a single Zustand store
- In-app "Report a problem" feedback flow wired to the live `POST /feedback` backend, cold-start-tolerant (manual `AbortController`, 90s timeout, not `AbortSignal.timeout` which is unimplemented on Hermes), verified never to block the quiz
- A dedicated verification-only phase (Phase 6) that re-derived the entire dataset from grammar rules, ran a real cold-start test against a genuinely idle backend, and walked three research-flagged edge cases on-device — shipped zero code changes because everything already held

### What Worked
- **Bottom-up dependency ordering** (scaffold → dataset → engine → UI → feedback → verification) meant later phases never had to backtrack on earlier foundations — Phase 4's UI wired directly into Phase 3's pure functions with zero type drift, confirmed by the integration checker at milestone close.
- **Two independent dataset-accuracy passes** (human review in Phase 2, independent AI re-derivation in Phase 6) at different points in the project caught different things — the human catch (Phase 2) fixed `querer`'s conjugation-adjacent detail early; the later independent re-derivation (Phase 6) found zero further conjugation errors but surfaced a classification-boundary question that only became visible after the app's `includeIrregular` filter existed to reveal it as functionally significant.
- **Verification-only phases pay for themselves.** Phase 6 shipped zero code changes but converted "the SUMMARY says it works" into "an independent verifier ran the tests, re-read the code, and re-derived the numbers." This caught a self-correction opportunity mid-session: an early framing that `isIrregular` was "cosmetic" was wrong and got corrected before the user made an uninformed choice — worth flagging as a lesson below.
- **Human-verify checkpoints for physically-unreachable conditions** (Render cold start, iOS share-sheet cancellation, app backgrounding) were the right call — no amount of automated testing can exercise a genuinely idle free-tier backend or a real touch gesture, and the checkpoints surfaced a genuinely useful finding (there's no in-app navigation path back to Setup during an active quiz, which reinforces rather than undermines an invariant).
- **Milestone audit before completion** (gsd-verifier for the one phase missing a VERIFICATION.md, plus a fresh gsd-integration-checker pass across all 6 phases) caught that Phase 6 had never been through the standard verify step and closed that gap before the milestone was marked shipped, rather than discovering it later.

### What Was Inefficient
- Phase 6's VERIFICATION.md was missing entirely until the milestone audit step — it should have been generated at the end of Phase 6's execution, not retroactively during `/gsd:audit-milestone`. Costed one extra background-agent round trip.
- Two SUMMARY.md one-liner extractions (Phase 5, plans 01 and 04) were mis-parsed by the automated `summary-extract` tool (it picked up an unrelated heading/list line instead of the actual bold one-liner) and had to be manually corrected in MILESTONES.md after archival. Worth checking `summary-extract` output against the source file when a one-liner looks suspiciously like a checklist item or numbered list.
- The `portuguese-verb-memory` MCP's `currentFocus`/`nextTasks` state had drifted significantly stale (last updated after Phase 3) by the time Phase 6 finished — completions for Phases 4-6 had to be backfilled in a single catch-up pass rather than being recorded incrementally as each phase closed. Save-completion calls should happen at the same cadence as CLAUDE.md's stated lifecycle (after each phase), not batched at the end.

### Patterns Established
- **Classification flags with runtime behavior implications** (like `isIrregular` gating a filter) deserve explicit "is this cosmetic or functional?" verification before presenting a choice to the user — don't assume a dataset metadata field is inert without grepping its usages first.
- **Verification-only polish phases** are a reusable pattern for any app with hand-authored content or environment-dependent behavior (cold starts, native share sheets): dedicate a final phase to independently re-deriving content and manually exercising physically-unreachable conditions, budgeting for zero code changes as the expected happy path.
- **querer stays isIrregular: false** — documented as a deliberate, discussed decision (not an oversight) in both PROJECT.md's Key Decisions and the `portuguese-verb-memory` MCP, specifically because a future session re-reading only the dataset might otherwise "fix" it.

### Key Lessons
1. Before asking the user to decide on a dataset/schema flag change, grep its actual usages in the codebase first — "is this field load-bearing?" is answerable in seconds and prevents presenting a decision with an inaccurate premise (this happened once in Phase 6 and was self-corrected before the user acted on wrong information).
2. Generate each phase's VERIFICATION.md at the end of that phase's own execution, not retroactively at milestone audit time — it's cheaper to verify once inline than to spawn a dedicated backfill agent later.
3. Update the cross-repo memory MCP's current-focus/next-tasks/completions at the same cadence phases actually close, not in a single end-of-milestone catch-up — staleness compounds silently otherwise.
4. When extracting one-liners from SUMMARY.md files programmatically, spot-check outputs that look like list items or headings rather than prose — the extraction can silently grab the wrong section.

### Cost Observations
- Model mix: not tracked at per-call granularity this milestone; execution used a mix of direct orchestrator work and spawned `gsd-executor`/`gsd-verifier`/`gsd-integration-checker` subagents (worktree-isolated where parallel).
- Sessions: ~2 (an initial bootstrap/planning session, then a longer execution + audit + completion session for Phases 4-6 and milestone close)
- Notable: Phase 6 (4 plans, verification-only) shipped zero code diffs — its entire cost was verification labor (re-deriving 1,200 dataset cells, live cold-start test, 3 edge-case walkthroughs), which is exactly the kind of work automated tests structurally cannot replace but that a dedicated phase makes tractable to budget for.

---

## Milestone: v0.1 — Online Quiz, Exit Flow & UI Polish

**Shipped:** 2026-07-17
**Phases:** 5 (7, 8, 9, 10, and inserted 10.1) | **Plans:** 13

### What Was Built
- Live backend content fetch (`GET /content/verbs`) with Zod validation and fully silent fallback to the bundled local dataset on any failure — zero user-facing blocking or error, confirmed live against the real endpoint, not just a mock
- Async, race-safe quiz start: dataset source (remote or local) is resolved and snapshotted at the moment `startQuiz()` is called, so a background refresh completing mid-quiz can never swap an in-progress session's questions
- Clean end-quiz-early flow: a single shared confirmation routes both the header Exit control and the native swipe-back/hardware-back gesture, with no bypass path and a full-state reset on confirm
- App-wide visual polish: a shared design-tokens module (`src/theme/tokens.ts`) driving consistent spacing/typography/color across Setup/Quiz/Results, safe-area-correct layout verified on a real notched device
- A milestone-audit-driven gap closure (Phase 10.1, inserted): pulled the deferred FETCH-05 requirement forward to add a small, non-blocking "Using saved content" indicator, giving the local-fallback signal a real, visible surface without reopening the fetch step's silent-failure contract — human-verified on a physical iPhone under a genuine Airplane Mode network failure

### What Worked
- **Milestone-audit-driven gap closure as an inserted decimal phase** (10.1) worked cleanly end-to-end: the original audit found a genuine cross-phase requirements tension (FETCH-03's silence vs. UI-03's error-state framing), proposed three options, and the user picked the lowest-risk one (pull FETCH-05 forward) rather than reopening a locked contract. The full discuss → plan → execute → verify → re-audit cycle for a single-requirement gap closure took about as long as a normal small phase, not longer.
- **Insisting on a Release build (not the Debug dev-client) for on-device network-fallback testing** was the right call once discovered — a Debug dev-client requires live Metro connectivity at every launch, so testing "Airplane Mode fallback" against it would have actually tested "does the JS bundle fail to load," not the app's own fetch/fallback logic. This is a reusable lesson for any future on-device test involving simulated network loss.
- **Pattern-mapper + plan-checker before execution** caught the exact right integration point (`resolveVerbs()`'s existing memoization) ahead of time, so the executor never had to guess between "add a store field" vs. "read directly" — the plan itself specified the discretion call and its rationale, and the code review confirmed it was followed faithfully.
- **Re-running the milestone audit after a late-inserted gap-closure phase**, rather than trusting the original (now-stale) audit, correctly upgraded the milestone status from `gaps_found` to `tech_debt` and caught a real, separate documentation gap (FETCH-05 was still listed under "v2 Requirements (Deferred)" in REQUIREMENTS.md even after Phase 10.1 shipped it) before archiving.

### What Was Inefficient
- Getting a build onto a physical iPhone for the human-verify checkpoint took far longer than the actual verification: Expo Go's SDK 57 incompatibility (no compatible Expo Go build published yet), an unaccepted Apple Developer Program License Agreement, and a macOS Keychain signing-key authorization prompt (mistaken at first for an Apple ID password rather than the Mac login password) all had to be resolved serially before the first successful on-device build. None of this is specific to this project — it's generic Expo/Xcode/Apple-account friction — but it consumed roughly as much wall-clock time as the rest of Phase 10.1's execution combined.
- The iOS Simulator's Airplane Mode toggle was tried first and doesn't actually cut network for the simulator process (it shares the host Mac's network stack) — this was discovered only after already being deep into simulator-based verification, costing a detour before switching to a physical device.
- `expo run:ios` incidentally modified `app.json` (added a `bundleIdentifier`) and `package.json` (changed `ios`/`android` npm scripts from `expo start --ios/--android` to `expo run:ios/android`) as prebuild side effects of getting a device build working — these had to be manually reverted via `git checkout` before committing the actual verification SUMMARY.md, since they were tooling side effects unrelated to the plan's scope, not deliberate project changes.

### Patterns Established
- **On-device network-fallback verification requires a Release build**, not a Debug dev-client — document this as a standing convention for any future phase whose human-verify checkpoint involves simulating network loss on a physical device.
- **Milestone-audit gap closure as an inserted decimal phase** (e.g., `10.1`) is now a proven pattern for this project: a small, single-requirement fix gets the full discuss/plan/execute/verify treatment rather than being handled as an ad hoc patch, and the milestone audit gets re-run afterward rather than trusting the stale original.
- **REQUIREMENTS.md's deferred/v2 section needs an explicit "pulled forward" edit** whenever a gap-closure phase promotes a previously-deferred requirement — otherwise the traceability table and the deferred-items list silently disagree about a requirement's status (caught this milestone before the audit re-run, but only by manual inspection, not automatically).

### Key Lessons
1. Before attempting on-device human-verify of any network-dependent behavior (fallback, offline mode, timeout handling), confirm upfront whether the test needs a Release/standalone build vs. a Debug dev-client — a dev-client's own Metro dependency can make network-loss testing test the wrong thing.
2. Getting first-time physical-device signing working (Apple PLA acceptance, Keychain authorization, provisioning profiles) is generic cross-project friction, not something to debug from first principles each time — recognize the error classes quickly (PLA update available, keychain access prompt, missing provisioning profile) and route to the standard fix rather than re-deriving it.
3. When a gap-closure phase (or any phase) promotes a requirement across sections of REQUIREMENTS.md (e.g., v2-deferred → active milestone), update both the deferred list and the traceability table in the same edit — a re-audit will catch the mismatch, but it's cheaper to get it right the first time.
4. `expo run:ios`/`expo prebuild` can silently modify `app.json`/`package.json` as a side effect of getting a one-off device build working — check `git status` after any manual device-build detour and revert incidental changes before committing planned work.

### Cost Observations
- Model mix: mix of direct orchestrator work and spawned `gsd-planner`/`gsd-executor`/`gsd-plan-checker`/`gsd-verifier`/`gsd-code-reviewer`/`gsd-integration-checker`/`gsd-pattern-mapper` subagents (opus for planning, sonnet for research/checking/execution/verification).
- Sessions: ~2 (a planning/execution session for Phases 7-10, then a longer session covering Phase 10.1's plan → execute → on-device-verify → code-review → phase-verify → milestone-audit-re-run → complete-milestone chain, interrupted mid-flow by physical-device build troubleshooting)
- Notable: Phase 10.1 was the smallest phase by code diff (5 files, ~160 lines) but had the longest wall-clock time of any single phase in the milestone, entirely due to first-time physical-device build setup — a one-time cost that should not recur for future phases needing device verification on this same machine/account.

---

## Milestone: v0.2 — Lafa Design System + Tense Label Refresh

**Shipped:** 2026-07-19
**Phases:** 2 (11, 12) | **Plans:** 4

### What Was Built
- App-wide rebrand from "Portuguese Verb Quiz" to "Lafa": `src/theme/tokens.ts` rewritten with the Lafa palette (colors, typography, spacing, radius incl. a new `pill` radius), consumed by all 3 screens and both shared components (`OfflinePill`, `ReportFeedbackModal`) with zero hardcoded hex remaining anywhere
- Setup heading, `app.json` `expo.name`, and the native share message all read "Lafa"
- Displayed tense labels refreshed for A1-A2 clarity — `preterite` → "Completed past", `imperfect` → "Imperfect past" — with the exact Portuguese grammar term shown inline-parenthesized on the Quiz screen's meta row only, gated to preterite/imperfect
- Internal enum literals and the `POST /feedback` payload left byte-for-byte unchanged throughout — independently verified via grep that `src/feedback/` has zero references to any label map
- A pending human-verification item (WCAG contrast on the locked palette, flagged by Phase 11's own code review) was resolved via on-device review in Expo Go rather than left open — user accepted the palette as-is

### What Worked
- **User-driven "skip research" calls on small, well-scoped phases paid off cleanly.** Phase 12 skipped research, VALIDATION.md, and UI-SPEC.md entirely — CONTEXT.md already locked exact wording/placement/format from discuss-phase, so research would have mostly restated known decisions. Both the plan-checker and verifier passed clean with zero rework, confirming the judgment call was right-sized to the task.
- **Pattern-mapper flagging a genuinely new sub-pattern early** (Phase 12's `tenseGrammarNames` as a novel partial-map shape with no existing analog in the codebase) let the planner write explicit, unambiguous instructions (D-08: must NOT overload `tenseLabels`) rather than leaving the executor to guess at a shape from a vague "add secondary labels" instruction.
- **Deferring a human-judgment verification item to milestone-audit time, rather than blocking phase completion on it,** kept Phase 11 moving (marked `human_needed`, not blocked) while still surfacing the WCAG contrast question for an explicit accept/reject decision before the milestone shipped — the audit step is exactly the right checkpoint for this kind of design-value call, not phase-verify.
- **Integration checker catching a real but non-blocking wiring nuance** (LABEL-02's grammar-name text not using `colors.textSecondary`/`typography.caption` despite the milestone brief expecting that reuse) surfaced a documentation/expectation mismatch worth logging as tech debt, without incorrectly treating an explicit implementer-discretion decision (D-07 in `12-CONTEXT.md`) as a defect.

### What Was Inefficient
- Running `npm run lint` during the integration-check step auto-scaffolded ESLint config (`eslint`/`eslint-config-expo` + `eslint.config.js`) as an unplanned side effect — this was flagged as carried-over tech debt since v0.0 ("ESLint not installed"), so it was a welcome resolution, but it landed as a surprise mid-audit rather than a deliberate phase task, and needed a separate confirm-and-commit step to avoid silently bundling it into the milestone-audit commit.
- Phase 11's `11-HUMAN-UAT.md` sat in `status: partial` / `result: pending` through phase-verify and into milestone-audit — the human-verification loop for on-device checks isn't yet wired to prompt automatically at a natural checkpoint (e.g., right after the user confirms they've seen the build running), so it required an explicit question during `/gsd:complete-milestone` to close out rather than being resolved earlier in the flow.

### Patterns Established
- **Small, well-scoped display/copy-only phases can legitimately skip research, VALIDATION.md, and UI-SPEC.md** when CONTEXT.md from discuss-phase already locks exact wording, placement, and format — treat this as a deliberate scope call to make explicit (and log in Key Decisions), not silently skip.
- **Milestone audit is the right checkpoint for open human-judgment items from phase verification**, not phase completion itself — a phase can legitimately ship as `human_needed` and get its open item resolved (accept/reject/follow-up) explicitly at the next milestone boundary rather than blocking on it mid-phase.

### Key Lessons
1. When a phase's CONTEXT.md already locks exact copy/wording/placement from discuss-phase, treat research/VALIDATION.md/UI-SPEC.md as optional rather than default — ask explicitly rather than defaulting to always-run, and log the skip decision in Key Decisions so it's traceable later.
2. A `human_needed` VERIFICATION.md status is not a blocker — it's a deferred decision. Surface it explicitly at milestone-audit time with the original evidence (contrast ratios, code-review findings) rather than re-deriving it, and record the resolution in both the phase's HUMAN-UAT.md and VERIFICATION.md so the audit trail is complete.
3. Side effects from diagnostic commands run during an audit (e.g., `npm run lint` auto-scaffolding config) should be surfaced and confirmed with the user before committing, even when they resolve pre-existing tech debt — don't silently fold unplanned dependency/config changes into an audit or archive commit.

### Cost Observations
- Model mix: opus for planning (`gsd-planner`), sonnet for research-skip decisions, pattern-mapping, plan-checking, execution, verification, and integration-checking across both phases.
- Sessions: ~3 (Phase 11 plan+execute, Phase 12 plan+execute as a separate `/gsd:plan-phase`+`/gsd:execute-phase` cycle, then a milestone-audit + complete-milestone session)
- Notable: Phase 12 (1 plan, 3 tasks, 3 files) was the smallest phase of any v0.2/v0.1/v0.0 phase by scope and shipped with zero deviations and zero rework — the smallest phase yet was also one of the cleanest executions, likely because CONTEXT.md's decisions were unusually exhaustive (D-01 through D-10) relative to the phase's actual size.

---

## Milestone: v0.3 — Learning Quality Upgrade

**Shipped:** 2026-07-21
**Phases:** 4 (13, 14, 15, 16) | **Plans:** 8 | **Sessions:** ~1 (planning + execution + audit + completion, spread over parts of two calendar days)

### What Was Built
- A 3-way `VerbMode` union (`regular_only`/`mixed`/`irregular_only`) replacing the boolean `includeIrregular` toggle outright — filters both the quiz-question pool and the distractor pool from a single source of truth
- A 3-tier pedagogical distractor strategy (same-verb wrong-subject → same-verb wrong-tense with Completed-past/Imperfect-past priority → cross-verb same-conjugation-class fallback), still guaranteeing exactly 4 unique choices / 1 correct answer
- A new `src/learning/` domain module: Zod-validated parsing of the backend's optional `learning`/`formIndex` content, plus a pure `selectExplanation` function resolving a wrong answer's exact `{tense, subject}` slot to a backend-authored template string
- A new `ExplanationPanel` component wired into the Quiz screen between the answer choices and the Next button, fail-closed (no panel, no crash) whenever content is unavailable
- Two pre-existing wiring bugs found and fixed along the way (not part of the original scope): `useQuizStore` was silently discarding `resolveVerbs()`'s `learning` field, and `quiz.tsx`'s `currentVerb` lookup read from the bundled local dataset instead of the session's resolved/fetched snapshot — meaning `formIndex` was never available even on a successful remote fetch until Phase 16 fixed both

### What Worked
- **Spawning the plan-checker with a concrete, one-line-fixable blocker** (a YAML `depends_on` ID format mismatch) let the orchestrator patch it directly rather than re-spawning the planner — cheaper than a full revision-loop iteration for a mechanical fix, and the same applied to closing 4 metadata-only warnings (RESEARCH.md heading format, VALIDATION.md/UI-SPEC.md sign-off checkboxes).
- **Reading the actual live backend response directly** (`curl` + a small Node parse script), rather than trusting `learning`/`formIndex` presence from CONTEXT.md's prior-session notes, caught a real problem fast: the deployed Render instance was stale and hadn't picked up the backend repo's own already-shipped v0.3 code. This was diagnosed and confirmed within minutes once the human-verify checkpoint showed no panel appearing, rather than being misdiagnosed as a mobile-side bug.
- **Worktree-isolated executor agents caught their own merge gaps.** Both Phase 16 plans' worktrees had been forked before their dependencies (Phase 15's `src/learning/` module, Plan 16-01's store fields) landed on `main`; each executor detected this via a failing `typecheck`/`test` run and self-corrected by merging `main` into its own worktree branch before continuing — the orchestrator never had to intervene mid-execution.
- **The "not seeing it" debugging loop resolved in two clean diagnostic passes**, not guesswork: first confirming the live backend genuinely lacked `learning`/`formIndex` (a cross-repo deploy gap the user then fixed independently), then — after the user still didn't see it — confirming the wave-2 worktree's code had simply never been merged into the `main` checkout the user was running from. Each diagnosis was made by direct inspection (curl'ing the live endpoint; `git log`/`grep` on the running checkout) rather than assumption.
- **Unrelated native-tooling failures (Expo Go incompatibility, CocoaPods stale-podspec-cache errors, a USB device-pairing red herring) were each diagnosed from their actual error output** rather than treated as blockers requiring a workflow pause — `pod install`'s "changed dependency version" message pointed straight at deleting `ios/Pods`/`Podfile.lock` and reinstalling; `xcrun devicectl` (not the stale `xctrace` listing) confirmed the physical device was actually connected.

### What Was Inefficient
- The physical-device verification path for Phase 16's checkpoint took several back-and-forth turns before landing: Expo Go incompatibility → simulator-only `npm run ios` → USB device offline in `xctrace` (but not in `devicectl`) → CocoaPods stale-podspec-cache failure after switching to `expo run:ios --device`. None of this was specific to the plan's own code, but it consumed real wall-clock time before the actual MODE-01/EXPL-02/03/04 checks could run — this is the same class of "generic Expo/Xcode/device friction" flagged in v0.1's retrospective, still recurring.
- `REQUIREMENTS.md`'s traceability table and checkboxes drifted stale for 6 of 14 requirements (MODE-02/03, TEST-03, EXPL-01, TEST-05, plus MODE-01 legitimately pending) despite their phases' own VERIFICATION.md files marking them SATISFIED — caught only during the milestone audit's 3-source cross-reference, not incrementally as each phase closed. This is the same "requirements doc-sync" gap noted informally in earlier milestones' audits, now confirmed as a recurring pattern rather than a one-off.
- Two SUMMARY.md one-liner extractions during `/gsd:complete-milestone` (Phase 15's two plans, Phase 16's plan 02) returned `null` or a garbled deviations-log fragment instead of the actual one-liner — required manually reading the SUMMARY.md files and writing MILESTONES.md's accomplishments by hand rather than trusting the automated extraction, the same failure mode flagged in v0.0's retrospective.

### Patterns Established
- **When a human-verify checkpoint reports unexpected behavior ("I don't see it"), diagnose by direct inspection before assuming the plan's code is wrong** — check the live external dependency first (curl the actual endpoint), then check whether the code under test is actually the code the user is running (worktree vs. `main`, stale build, wrong branch) before re-opening the plan itself.
- **Worktree-isolated executors that hard-depend on another in-flight plan's output should expect to self-heal via a `main`-merge-into-worktree** when dispatched before the dependency lands — this is now observed twice (Phase 16-01 and 16-02 both did it independently) and should be treated as expected executor behavior, not a deviation to flag as risky.
- **Requirements-doc staleness is now a confirmed recurring pattern, not incidental** — worth treating `REQUIREMENTS.md`'s traceability table as needing an explicit sync check at every phase close, not just at milestone-audit time.

### Key Lessons
1. When on-device verification shows nothing where something is expected, check the live external dependency (API response shape) before assuming the plan's mobile-side code is broken — a `curl` + small parse script is often faster than re-reading the diff.
2. Also confirm the code under test is actually merged into the checkout the human is running — an unmerged worktree branch produces the exact same symptom ("I don't see it") as a genuine code bug, and is easy to rule out first with `git log`/`grep` on the running directory.
3. Physical-device build friction (Expo Go SDK incompatibility, CocoaPods podspec-cache drift, USB pairing/`xctrace` staleness vs. `devicectl`) is now a 3-milestone-recurring cost class (v0.1, and now v0.3) — worth a short standing runbook so future sessions recognize the error signatures immediately rather than re-diagnosing from scratch each time.
4. Requirements-doc sync (checkboxes + traceability table) should be checked at each phase's own close, not deferred entirely to milestone-audit — 6 of 14 v0.3 requirements needed correction in the same audit pass, a pattern also seen (in smaller form) in prior milestones.

### Cost Observations
- Model mix: opus for planning (`gsd-planner`), sonnet for research, pattern-mapping, plan-checking, execution (worktree-isolated), phase verification, integration-checking, and milestone audit.
- Sessions: ~1 continuous session spanning plan-phase 16 → execute-phase 16 → audit-milestone v0.3 → complete-milestone v0.3, with real-world interruptions for on-device debugging (backend redeploy, worktree merge, physical-device build troubleshooting) handled inline rather than requiring separate sessions.
- Notable: this was the fastest milestone from kickoff to ship (~1 day, 2026-07-20 → 2026-07-21) despite being tied for the most phases (4) of any milestone so far — the two debugging detours (backend staleness, unmerged worktree) were resolved in minutes each once diagnosed correctly, not multi-turn investigations.

---

## Milestone: v0.4 — Backend v0.4 Contract Sync + Product Feedback

**Shipped:** 2026-07-22
**Phases:** 3 (17, 18, 19) | **Plans:** 7 | **Sessions:** ~2 (execute-phase 19 → audit-milestone → complete-milestone, following a prior planning session)

### What Was Built
- A byte-for-byte copied backend v0.4 sample fixture (`__tests__/fixtures/content-verbs-v0.4.sample.json`) proving mobile's existing `validateDataset`/`LearningContentSchema`/`fetchRemoteVerbs` all accept the real contract shape, with zero cross-repo coupling at test time
- `selectExplanation` extended to interpolate the selected (wrong) answer's tense/subject labels (`matches[0]`-derived, omitted on tied-disagree) and append backend-authored `tenseNotes`/`subjectHints` as separate lines — zero signature change, fail-closed contract fully preserved
- A new `src/productFeedback/` domain module — a deliberate zero-shared-code structural mirror of `src/feedback/` (schema, categories, payload, submit, `ProductFeedbackModal`) — wired into all 3 screens as a "Help us improve" entry point, structurally independent of the existing quiz-answer "Report a problem" flow
- A real cross-repo contract gap caught live: the backend's `POST /product-feedback` route wasn't deployed yet at the first on-device check (404), diagnosed via direct `curl`, resolved by the user shipping the backend route mid-checkpoint, then re-verified (201) by both the human operator and an independent `gsd-verifier` live-curl check during phase verification

### What Worked
- **Parallel worktree dispatch for independent-file plans (19-03, 19-04) caught its own dependency gap without orchestrator intervention** — both worktrees had forked before Wave 2's `ProductFeedbackModal.tsx` landed on `main`; each executor detected the missing dependency via its own read/typecheck step and self-corrected with a fast-forward merge of `main` before implementing, the same self-healing pattern first seen in v0.3's Phase 16.
- **Diagnosing the Phase 19 human-verify "something went wrong" report by direct `curl` against the live backend**, rather than assuming a mobile-side bug, took one command to produce a conclusive 404 and matched a risk the phase's own threat model (T-19-09) had already flagged in advance — the fastest of any milestone's "unexpected behavior" diagnosis so far, because the threat was pre-registered rather than discovered cold.
- **Independent re-verification of a user-reported fix** (gsd-verifier re-curling `POST /product-feedback` itself during phase verification, rather than trusting the SUMMARY's narrative that the backend now worked) caught nothing new here, but is the right standing practice for any cross-repo claim resolved outside the mobile repo's own test suite.
- **Milestone audit found and fixed a doc-sync gap on the first read**, not via a separate audit-then-fix cycle: CONTRACT-01/02/03 were still `[ ]`/"Pending" in REQUIREMENTS.md despite Phase 17's VERIFICATION.md and SUMMARY.md frontmatter both confirming completion — same class of gap already caught and fixed for PFDBK-01..05/TEST-07 right after Phase 19 executed, now recognized quickly enough to fix inline rather than needing a second pass.

### What Was Inefficient
- The requirements-doc-sync gap (CONTRACT-01/02/03 unchecked despite passed verification) is the fourth consecutive milestone to surface this exact pattern (v0.1's FETCH-05, v0.3's 6-of-14 stale requirements, now v0.4's 3-of-14) — it is caught every time by audit/verification, but never prevented at the phase-close step itself, despite being flagged as a known recurring pattern since v0.3's retrospective.
- Phases 17/18/19's `VALIDATION.md` files were never updated post-execution (all task rows still "⬜ pending", sign-off checklists unchecked) despite each phase's independent VERIFICATION.md confirming all tests passed — this is a new instance of a gap Phase 15 (v0.3) already exhibited once, now confirmed across 3 consecutive phases in the same milestone, suggesting the VALIDATION.md-update step is missing from the executor's own close-out checklist rather than being an isolated oversight.

### Patterns Established
- **A phase's own threat model (STRIDE register) is a legitimate pre-registered hypothesis for human-verify diagnosis** — when a checkpoint reports unexpected behavior, check the phase's own threat register first for a matching entry before diagnosing from scratch; Phase 19's T-19-09 named the exact failure mode that occurred, cutting diagnosis to a single `curl` call.
- **Independent live-endpoint re-verification during milestone/phase audit** (not just trusting a human-reported "it works now") is now a repeatable, cheap check (one `curl` call) worth doing any time a cross-repo blocker was resolved mid-session — confirms the fix rather than the report of the fix.

### Key Lessons
1. When a phase ships with a threat model / STRIDE register, check it first during human-verify diagnosis — a pre-registered risk (like T-19-09's contract-mismatch entry) often names the exact failure mode, turning a diagnosis into a single confirming command instead of an investigation.
2. Requirements-doc staleness (checkboxes/traceability table lagging behind actual VERIFICATION.md/SUMMARY.md completion) has now recurred in 4 of 5 milestones (v0.1, v0.3, v0.4, and implicitly others) — this is a structural gap in the phase-close step, not an occasional slip; a future session should consider adding an explicit REQUIREMENTS.md sync check to the phase-completion tracking-update step itself, not leave it to audit time.
3. `VALIDATION.md` staleness (task rows never flipped from "pending" post-execution) is now observed across 4 phases total (15 in v0.3, 17/18/19 in v0.4) — same root cause as lesson 2: the executor's close-out checklist doesn't currently include a VALIDATION.md sync step.
4. When a cross-repo blocker is resolved mid-session based on a user report ("I pushed the backend, it works now"), have a verifier independently re-check the live system before accepting the report at face value — cheap insurance, and it corroborated rather than merely trusted the fix here.

### Cost Observations
- Model mix: sonnet for all execution/verification/integration-checking this milestone (worktree-isolated parallel dispatch for Wave 3's two independent-file plans).
- Sessions: ~2 (execute-phase 19 through to milestone completion, following an earlier planning session for phases 17-19)
- Notable: Phase 19 (5 plans) was the largest single phase of this milestone and the only one requiring a non-autonomous human-verify checkpoint; it was also the only phase to surface a genuine cross-repo blocker, resolved within the same session rather than deferred — the fastest cross-repo-blocker resolution of any milestone so far (single `curl` diagnosis → user pushes fix → single re-verify), likely because the phase's own threat model had already named the exact risk in advance.

---

## Milestone: v0.5 — iOS TestFlight Readiness

**Shipped:** 2026-07-25
**Phases:** 5 (20, 21, 22, 23, 24) | **Plans:** 11 | **Sessions:** ~3 (execute-phase 24 spanning multiple operator checkpoints → audit-milestone → complete-milestone, following a prior planning session)

### What Was Built
- Native dependency graph proven to build on EAS's cloud infrastructure — the app's first-ever real native build — surfacing and fixing a real npm-version lockfile mismatch (Node 25/npm 11 local vs. Node 22/npm 10 EAS build image) along the way
- Release identity locked (`bundleIdentifier`, `slug`/`scheme`, `buildNumber`) before any real build, deliberately accepting a known EAS project slug/local-slug mismatch (IDENT-04) as carried-forward, documented risk rather than blocking Phase 21 on it
- Lafa-branded 1024x1024 alpha-free app icon and splash mark generated via a reproducible `@resvg/resvg-js`+`sharp` pipeline (`scripts/generate-brand-assets.ts`), with two real rendering bugs found and fixed mid-phase (solid-crescent swoop fill, false-alpha PNG encoding)
- `eas.json` build/submit profiles declared, export-compliance set proactively
- Both known `react-hooks/set-state-in-effect` lint errors fixed via a render-time reset pattern — deviated from the plan's literal `useRef` to `useState` mid-execution because this project's React Compiler (`experiments.reactCompiler: true`) forbids ref reads/writes during render
- A reusable, checked-in live-backend preflight script (`scripts/preflight.ts`) verified all 4 mobile-facing endpoints both warm and genuinely cold (>15 min idle)
- The first real signed production iOS build — surviving two genuine blocking bugs discovered live during the human checkpoint (the IDENT-04 slug mismatch, and the npm-version lockfile drift recurring a second time) — submitted via an App Store Connect API Key (the current `eas-cli` version has no interactive Apple ID/password submit path at all, a version-driven surprise) and confirmed installed/launched by an internal TestFlight tester

### What Worked
- **Executing an entirely human-checkpoint phase (24-03) conversationally, one task at a time, worked well for a release-engineering milestone** — no subagent was appropriate for waiting on a >15min cold-instance window or interactive Apple ID/API-key auth, so the orchestrator walked the operator through each of the 3 tasks directly, catching and fixing 2 real blocking bugs live rather than deferring them to a "known issue."
- **Presenting a two-option AskUserQuestion at each blocking discovery** (revert slug vs. new EAS project; regenerate lockfile; skip vs. proceed with external testers; backfill vs. accept tech debt) kept the operator in control of every consequential, hard-to-reverse decision without slowing down the actual fix — the same pattern used successfully for architecture-adjacent gray-area calls in prior milestones, now proven for release-ops decisions too.
- **A phase's own prior carried-forward finding (IDENT-04, flagged by Phase 21, closed with "no dashboard fix exists" evidence) predicted the exact failure Phase 24 hit** — when the blocker actually occurred, the fix was already partially scoped by that earlier investigation, cutting diagnosis time to near zero.
- **Retroactively backfilling two phases' VERIFICATION.md files during milestone audit, using evidence already gathered in that same audit session, closed a `gaps_found` audit status to `passed` in the same session** rather than deferring to a separate gap-closure phase — appropriate because the underlying evidence (live re-checks, `git log` cross-referencing) was already collected, not fabricated after the fact.

### What Was Inefficient
- **Phase 20 and Phase 22 never had a `gsd-verifier` pass run against them** — a genuine process gap, not caught until milestone audit. Both phases' actual requirements were solid (confirmed independently), but the audit had to spend real effort re-deriving evidence that a contemporaneous verification pass would have produced for free at phase-close time.
- **The npm-version lockfile mismatch (Node 25/npm 11 local vs. Node 22/npm 10 EAS build image) recurred identically in Phase 24 despite being found, fixed, and explicitly flagged as a recurrence risk in Phase 20** ("recommend adding a durable Node-version pin... so this class of drift can't silently recur") — the recommendation was written down but never acted on, and the exact same bug cost another full diagnosis-and-fix cycle 2 phases later.
- **`eas submit`'s actual auth flow (App Store Connect API Key only, no interactive Apple ID path) diverged from what the phase plan assumed (interactive Apple ID login)** — a version-drift surprise discovered live at the worst possible time (mid-submission), not during planning/research.

### Patterns Established
- **Human-checkpoint-only phases (all tasks `checkpoint:human-verify`, `autonomous: false`) are best executed conversationally by the orchestrator itself, not delegated to a subagent** — the orchestrator has the full context needed to interpret unexpected operator-reported output (build errors, CLI auth prompts) and route to a fix inline, whereas a subagent would need to re-derive that context or halt.
- **When a live tool's behavior diverges from what the plan assumed (a missing auth method, a changed CLI flow), treat it as a version-drift finding to resolve in the moment, not a plan defect to blame** — same disposition already established for build-error handling in v0.5's Phase 20 CONTEXT.md, now confirmed at the milestone-audit level too.
- **Retroactive VERIFICATION.md backfill is a legitimate closure path for a `gaps_found` audit** when the underlying evidence is independently re-derivable from live repo state (not just trusting old SUMMARY claims) — mark it `retroactive: true` in frontmatter for honest traceability rather than backdating it to look contemporaneous.

### Key Lessons
1. A tooling-version mismatch found and fixed once (Phase 20's lockfile drift) will recur if the fix isn't made durable (a pinned `.nvmrc`/CI Node-version guard) — "we already diagnosed this" is not the same as "this can't happen again." Carried forward explicitly into v0.5's PROJECT.md Out of Scope as a strong candidate for the next milestone, not left as a passive footnote.
2. Every phase should get a `gsd-verifier` pass at phase-close time, even release-engineering phases with no application code — skipping it (Phase 20, 22) doesn't remove the need for verification, it just moves the cost to milestone-audit time and creates a `gaps_found` status that requires explicit user sign-off to resolve.
3. When a plan assumes a specific external tool's auth/UX flow (interactive Apple ID login, a specific CLI prompt sequence), that assumption is a research artifact with a shelf life — CLI tools change between planning and execution, and the plan's own literal steps should be treated as a starting hypothesis to verify live, not a guaranteed script.
4. Carrying forward a known-but-unresolved finding (IDENT-04) with a clear "handed to Phase X with two concrete resolution options" disposition, rather than either force-resolving it prematurely or silently ignoring it, paid off directly — when the blocker actually materialized, the fix was already half-scoped.

### Cost Observations
- Model mix: sonnet for all execution/verification/integration-checking this milestone (2 parallel worktree-isolated executors for Wave 1, conversational human-checkpoint execution for Wave 2/Phase 24-03).
- Sessions: ~3 (execute-phase 24 spanning the operator's real-world >15min idle wait and interactive EAS auth, then a separate audit-milestone session, then complete-milestone), following an earlier planning session for phases 20-24.
- Notable: this was the first milestone with zero new application/product code — 100% of the diff was release config, two lint-pattern fixes, and two new standalone scripts. Despite that, it required the most real-world/external-system interaction of any milestone so far (EAS cloud builds, Apple ID/API-key auth, App Store Connect UI, TestFlight installs) — a different risk profile than prior product milestones, dominated by tooling/environment drift rather than application logic bugs.

---

## Milestone: v0.6 — Lafa Branding + Expo Splash Cleanup

**Shipped:** 2026-08-16
**Phases:** 5 (25, 26, 27, 28, 29) | **Plans:** 8 | **Sessions:** ~2-3 (planning + execution across Phases 25-28, then a Phase 29 EAS-build session split across two sittings, then milestone close)

### What Was Built
- Brand-asset generation pipeline rebuilt around a single user-supplied SVG source (`assets/brand/lafa-icon.svg`), retiring all AI-generated concept assets with zero remaining references
- `src/theme/tokens.ts`'s `colors` export repointed to the new 10-key Lafa guideline palette, with `pressed`/`info`/`infoSoft` added as new alias keys, verified via an exact `toEqual()` test
- Expo-blue splash and adaptive-icon backgrounds replaced with the warm Lafa canvas (`#FFF9F6`); `app/_layout.tsx` themes native headers/status bar/runtime root background to eliminate the post-splash white flash
- Every screen and shared component (Setup, Quiz, Results, both feedback modals, `OfflinePill`, `ExplanationPanel`) wired to the new tokens, including pressed-state visuals via `Pressable`'s function-form `style` prop (first use of that pattern in this codebase) — zero remaining old-palette hex confirmed by a phase-wide regression grep
- `scripts/validate-brand.ts`, a new standalone, exit-code-carrying validator (config hex, PNG dimensions/alpha, generator source hygiene) wired to `npm run validate-brand`, empirically proven to actually gate (forced-failure test confirmed exit 1)
- A dated developer sign-off on a real EAS `preview`-profile iOS build confirming the full rebrand end-to-end, after fixing a `package.json`/`package-lock.json` react-native version drift that was blocking `npm ci` on EAS's build server

### What Worked
- **Splitting Phase 29's plan 02 across two sessions** (author `HUMAN-UAT.md` and pause vs. actually run the EAS build + capture sign-off) matched the real constraint that the second half needs the developer physically present with a device and EAS credentials — the plan wasn't forced to pretend it could finish autonomously.
- **Treating the `npm ci` ERESOLVE failure as a blocking pre-existing bug, not scope creep**, and fixing it the structurally-correct way (regenerate the lockfile against a clean slate) rather than reaching for `--legacy-peer-deps`/`--force` kept the dependency tree's actual resolution correct instead of masking a real conflict — consistent with how the same class of bug was handled in v0.5.
- **A phase-wide regression gate (grep for retired hex values + manual press-tracking patterns) run as an explicit Task 3** in Phase 28's last plan, rather than trusted implicitly from earlier plans' own scoped diffs, caught the milestone's cross-cutting UI-02 requirement with a single command instead of a screen-by-screen re-audit.
- **`validate-brand.ts` declaring its forbidden-hex/retired-asset literals independently from `generate-brand-assets.ts`** (rather than importing them) meant the validator couldn't silently agree with a broken generator — a deliberate design choice from CONTEXT.md, confirmed correct by the fail-path proof (forced `#E6F4FE` perturbation → exit 1, then confirmed a clean revert).

### What Was Inefficient
- **The npm-version lockfile drift bug recurred for a third time** (Phase 20 in v0.5, Phase 24 in v0.5, now Phase 29 in v0.6) — the exact same root cause (local npm tolerating a `package.json`/lockfile mismatch that `npm ci` on EAS's build server doesn't) despite being flagged as "a strong candidate for the next milestone" after both prior occurrences. Writing the recommendation down twice did not make it happen.
- **REQUIREMENTS.md's checkboxes and traceability table for UI-01/UI-02 (Phase 28) and VALID-01/02/03 (Phase 29) were still unchecked/"Pending" at milestone-close time**, despite both phases' own VERIFICATION.md/SUMMARY.md files independently confirming completion (Phase 28: 7/7 truths verified, `human_needed` only pending the already-approved HUMAN-UAT; Phase 29: VALID-01/02/03 explicitly stated "all closed" in the SUMMARY) — caught only at `/gsd:complete-milestone` time via the pre-close audit surfacing stale `human_needed`/`unknown` statuses, which on inspection turned out to be false positives (both HUMAN-UAT.md files were already dated-approved). This is the same requirements-doc-sync gap flagged as a structural, recurring pattern in every prior milestone's retrospective (v0.1, v0.3, v0.4) — still not prevented at phase-close time in v0.6 either.
- **The pre-close artifact audit's `uat_gaps`/`verification_gaps` flags were stale metadata, not real gaps** — both Phase 28 and Phase 29's `HUMAN-UAT.md` files already read "APPROVED by developer" in their content, but the audit tool's own status field (`unknown`/`human_needed`) hadn't been updated to match. Required manually reading the actual file contents to distinguish a real open item from a stale flag, rather than trusting the audit's structured summary at face value.

### Patterns Established
- **A brand/asset regression validator should declare its own forbidden-value literals independently of the generator it's validating** — this is now a confirmed, deliberate pattern (documented in 29-CONTEXT.md's D-03) worth applying to any future "prove X still holds" validation script in this codebase.
- **Pressed-state visuals belong on `Pressable`'s function-form `style` prop, not `onPressIn`/`onPressOut` + manual `useState` tracking** — first use in this codebase (Phase 28), confirmed regression-gated (zero `onPressIn`/`onPressOut` matches), now the standard approach for any future interactive-state styling.

### Key Lessons
1. The npm-version lockfile drift (local npm tolerating a mismatch `npm ci` rejects) has now recurred three times across two milestones despite being flagged as a fix-later item twice. A written recommendation in a SUMMARY.md is not a mitigation — only an actual `.nvmrc`/CI Node-version guard would be. This is now the single most-recurring unaddressed tech debt item in the project and should be the first thing tackled in the next milestone, not carried forward a fourth time.
2. When a milestone-close pre-flight audit flags `human_needed`/`unknown` status items, read the actual referenced file's content before treating it as a real gap — the audit's structured status field can lag behind a human sign-off that already happened, and the fix is a one-line correction to the tracking metadata, not a blocker to close.
3. Requirements-doc staleness (checkboxes/traceability table lagging real completion) has now been observed at or near every milestone boundary since v0.1 — the repeated fix (catch it at complete-milestone time) works, but never being prevented at phase-close time means it's now a fully expected, budgeted-for step of every milestone close rather than a surprise. Worth treating as a standing item in the complete-milestone checklist rather than continuing to flag it as a "gap" each time.

### Cost Observations
- Model mix: sonnet for execution/verification across all 5 phases; no parallel worktree dispatch needed this milestone (phases were largely sequential due to real dependency chains — assets → tokens → config/UI → validation).
- Sessions: ~2-3 (Phases 25-28 executed across earlier sessions, Phase 29 split explicitly across two sessions to accommodate the developer's own EAS build/device-verification availability, then a separate milestone-close session)
- Notable: this was the second milestone (after v0.5) where an external tooling/environment bug (the lockfile drift) cost real diagnosis time despite being a known, previously-fixed issue — reinforcing that "fixed once" tooling bugs in this project need durable prevention, not repeated manual fixes.

---

## Milestone: v1.0 — Warm Brand Polish + App Store Submission Readiness

**Shipped:** 2026-10-11
**Phases:** 6 (30, 31, 32, 33, 34, 35) | **Plans:** 16 | **Sessions:** ~4-5. Phases 30-34 ran in one long session on 2026-08-16. Phase 35 was spread across the submission (2026-08-17), Apple's Guideline 2.1 info request and the resubmission (2026-08-18), and a close-out session on 2026-10-11 (UAT, security, Phase 30/32 verification backfill, PR, audit, milestone close).

### What Was Built
- A durable Node 22.23.2 pin in `.nvmrc`, `engines.node` and `eas.json` `build.production.node`. This finally closes the npm lockfile drift that hit three times in v0.5 and v0.6.
- The Warm Bold Mark became the official brand source. The asset generator now picks layers by stable id (via `linkedom`), fails loudly if an id is missing, and keeps the icon opaque. The icon was later checked on the real `.ipa`.
- A branded image lockup replaced the Setup screen's plain-text title. It is generated from a single SVG source using the same composed mark as the icon.
- A neutral `choicePressed` colour for answers that are pressed but not yet submitted. The rule that locked answer colours win lives in a pure, unit-tested `resolveChoiceStyle`.
- `validate-brand` extended to check the lockup (21 checks). We confirmed it fails when the lockup asset is missing.
- The full App Store Connect submission, with listing text, privacy answers, screenshots and a field-by-field submission log in `store/`, plus Support and Privacy pages on GitHub Pages. Apple raised a Guideline 2.1 info request; after resubmission, Lafa 1.0.0 is Ready for Distribution.

### What Worked
- **Fixing the drift with a durable artifact instead of another note.** Making the Node pin Phase 30, and a prerequisite for the phases that produce builds, meant the lockfile bug did not come back. That bug had been "recommended for later" three times before.
- **Pushing the real-build checks to the phase that makes a real build.** Phase 31 checked the icon's alpha locally. The check on the real `.ipa` was explicitly deferred to Phase 35 (D-10), and Phase 35 closed it by inspecting the actual build. Nothing was claimed before it could be shown.
- **Checking the live production state instead of reading planning docs.** Phase 30 was confirmed from the downloaded EAS build #6 log. That surfaced a factual error in the SUMMARY: the image's own Node was 22.23.1, not 22.23.2. The pin was still correct, but the documented reason for it was wrong.
- **Writing the privacy label from the code and the backend.** All three `fetch` call sites were listed, and the backend stopped logging IPs (`disableRequestLogging`) before the label went in. Apple's review accepted the label without questions.

### What Was Inefficient
- **Phases 30 and 32 had no VERIFICATION.md until milestone close.** Both were caught by downstream gates: `/gsd:ship` stopped on Phase 32, and progress/STATE flagged Phase 30. Each was backfilled with a gsd-verifier run. This is the same lesson as v0.5 (#13): skipping verification at phase close only moves the cost to the end of the milestone.
- **The requirements doc fell out of sync again.** BUILD-01..04 were still unchecked at close, and STORE-08 was "Pending" while STORE-09, which depends on it, was checked. Also, 11 REQ-IDs were missing from the SUMMARY `requirements-completed` frontmatter. This is the fifth or sixth milestone in a row with this gap.
- **`main` was left behind for four milestones.** `main` stopped at v0.2. All of v0.3–v1.0 (434 commits) was on `plan/phase-20` until a single PR at v1.0 close. A backlog commit made directly on `main` in the meantime caused a ROADMAP merge conflict.
- **The open-artifact audit gave a false positive again.** The cached `gsd-sdk` copy reported quick task 260816-k8y as "missing" because it doesn't recognise `<id>-SUMMARY.md` files. The local `gsd-tools.cjs` reported all clear. The auto-generated MILESTONES entry also picked up "Task 1 —" lines as accomplishments, counted the 999.1 backlog item as a phase, and had to be rewritten by hand.

### Patterns Established
- **Enforce environment pins at the build system, not only locally.** `eas.json` `node` is the field that actually controls what EAS runs. `.nvmrc` and `engines` only document and guard local machines.
- **Keep style rules that need a precedence order in a pure function with explicit tests**, not in style-array ordering where the last entry wins. This is now the pattern for any multi-state interactive styling.
- **Keep store submission material in the repo** (`store/`, plus `docs/` for public pages). Listing text, privacy answers and a submission log next to the code make the next App Store update a matter of comparing what changed, not redoing the work.

### Key Lessons
1. A recurring tooling bug stopped recurring as soon as it became a scheduled phase with a required artifact. Three earlier "recommend fixing later" notes did nothing. Lesson #14 is now confirmed by its own fix.
2. Run gsd-verifier at phase close for every phase, including config-only and asset-only phases. Both v1.0 phases that skipped it needed backfilling at milestone close, and one of them blocked `/gsd:ship`.
3. Merge to `main` at every milestone close, not once every several milestones. A branch that runs four milestones ahead turns one PR into a 434-commit review and invites conflicts with anything committed directly to `main`.
4. When a time-critical requirement appears near the end of a milestone (here, the Frankfurt API base-URL switch with a 2026-11-01 hard stop), record it with its deadline in PROJECT.md Active and STATE.md Pending Todos right away, so it leads the next milestone instead of being found late.

### Cost Observations
- Model mix: opus for planning, orchestration and audit; sonnet for execution, verification and integration checks.
- Sessions: ~4-5. Phases 30-34 were very fast (one day). Phase 35's calendar time was dominated by Apple's review cycle and the 2.1 info request, not engineering.
- Notable: the most expensive avoidable work was bookkeeping at milestone close (verification backfill, requirement checkboxes, rewriting the MILESTONES entry), not engineering.

---

## Milestone: v1.1 — Frankfurt API Cutover

**Shipped:** 2026-10-14
**Phases:** 4 (36, 37, 38, 39) | **Plans:** 11 | **Sessions:** ~3. Phases 36-37 and the App Review submission ran on 2026-10-11. The HAND-02 handoff and release record were on 2026-10-13. Phase 39, the audit and the milestone close were on 2026-10-14. The calendar time between sessions was mostly Apple's review.

### What Was Built
- One `API_BASE_URL` in `src/config/api.ts` for content, quiz feedback and product feedback, plus a Jest guard. The guard fails if the Oregon host appears anywhere in code or config, and asserts that the preflight literal matches.
- Timeouts sized for Render cold boots: 15s for the content fetch (the fallback is silent, so short is fine) and 45s for both feedback POSTs. A guard test proves the content fetch sends no cache headers and treats a raw 304 as fallback.
- Lafa 1.0.1 (build 8), built on EAS, installed from TestFlight and verified on a real iPhone: content and both feedback 201s reached Frankfurt, and the airplane-mode fallback worked.
- App Store release with automatic release and phased release off. It was live on 2026-10-12, five days ahead of target.
- Two dated handoff lines to the backend. HAND-01 started the deletion clock. HAND-02 set the Oregon-deletion gate: live AND (~48h quiet OR 2026-10-30).
- The droppable Phase 39 hardened `validate-brand` (pixel colour, lockup crop, repo-root paths, 40 checks) and corrected the v1.0 doc debt.

### What Worked
- **Recording the deadline at the end of v1.0 (lesson #4) paid off.** The Frankfurt cutover led v1.1 from day one, and 1.0.1 shipped about 2.5 weeks before the 2026-11-01 hard stop.
- **Gating the submission on the real-device E2E.** Phase 38 could not start until Phase 37's TestFlight E2E passed. The build that went to Apple had already been shown to reach Frankfurt.
- **Labelling the tech-debt phase as droppable up front.** Phase 39 ran during the App Review wait, used time that would otherwise have been idle, and never competed with the release path.
- **Working on `main` (lesson #3 applied).** No long-lived branch this milestone, so there was no end-of-milestone mega-PR and no merge conflicts.
- **Writing evidence verbatim.** Build ids, ASC status strings and backend log timestamps were copied as-is. "In Review" was recorded as "not observed" rather than given an invented timestamp.

### What Was Inefficient
- **Nyquist validation slipped again.** No phase is Nyquist-compliant: 36 and 39 have draft VALIDATION.md files, and 37 and 38 have none.
- **Requirements frontmatter drift recurred.** 38-02 has empty `requirements-completed`, and 39-02 uses a `requirements:` key. This is the sixth or seventh milestone with this gap.
- **The HAND-02 line was dated one day after Ready for Distribution**, missing the D-09 same-day rule. The content was correct.
- **Milestone-close tooling repeated v1.0's problems.** The open-artifact audit again flagged quick task 260816-k8y as "missing", a false positive. The auto-generated MILESTONES entry again counted backlog 999.1 as a phase and used a "1. Review notes entered after submit." line as the only accomplishment, so it had to be rewritten by hand.

### Patterns Established
- **Keep the backend host in one constant with a guard test.** Any future host move is a one-line change plus a failing test if the old host is still referenced anywhere.
- **Hand-back gates need a date clause.** A condition users can block indefinitely ("48h of no traffic") needs a hard backstop date.
- **Mark tech-debt phases droppable inside deadline milestones**, and schedule them into external wait windows (App Review, builds).

### Key Lessons
1. Tie the time-sensitive part of a milestone to an external deadline and gate each step on real evidence (device E2E before submit). v1.1 finished early with no rework.
2. A host change still cost a full App Store release. A custom API domain, or a minimum-version prompt, would turn the next infrastructure move into config only.
3. The `gsd-sdk` milestone-close helpers are not reliable in this repo: the `audit-open` false positive and the MILESTONES accomplishment extraction failed for the second milestone running. Expect to hand-edit the MILESTONES entry, or fix the tooling, instead of re-discovering this each time.
4. Nyquist and requirements-frontmatter upkeep need to happen at phase close. Doing it at audit time hasn't worked for several milestones.

### Cost Observations
- Model mix: opus for planning, orchestration and audit; sonnet for execution and verification.
- Sessions: ~3. Engineering took under a day (Phase 36). Most of the elapsed time was TestFlight processing and App Review.
- Notable: the cheapest milestone so far for the risk involved. The expensive parts were external waits, not rework.

---

## Milestone: v1.2 — Quiz Learning Improvements

**Shipped:** 2026-11-12
**Phases:** 5 (40-44) | **Plans:** 29 (Phase 44 alone had 12, including 3 gap-closure plans) | **Sessions:** ~5. Phases 40-42 ran on 2026-11-08, Phase 43 on 2026-11-09, and Phase 44 on 2026-11-09 to 2026-11-12. The last day covered the App Store Connect entry, App Review (about 6 hours), the release and this close.

### What Was Built
- Fail-closed parsing of the optional `sentences` block. It is carried through both remote result sites and snapshotted per session, so each question embeds its own sentence. The v1.2 contract fixture is pinned by sha256 against the backend.
- A `standard | fill_in_the_blank` question union and a 5+5 mix. It respects the tense and verb-mode filters, degrades to standard-only without sentences, and leaves scoring and sharing unchanged.
- One shared feedback layout: a text verdict, an `ExamplePanel` (highlighted form plus translation), the explanation, a pinned Next footer with reveal scroll, and a VoiceOver announcement.
- Fill-in-the-blank UI (`BlankSentenceCard`, a hint line, "blank" VoiceOver labels) and Report a problem on blanks, still with exactly 8 payload keys.
- Lafa 1.1.0, build 10, live on the App Store after a largest-Dynamic-Type gap closure (a ScrollView on Setup and Results).

### What Worked
- **Real-device and simulator checks caught a real bug before release.** REL-02f found that Setup didn't scroll at the largest text size, a problem since 1.0.x. Gap-closure plans 44-10..12 fixed it, rebuilt and reran the check before anything went to Apple.
- **Snapshotting at generation time.** Embedding each question's sentence made the "refresh can't change a live question" guarantee structural. The integration check confirmed screens never read the store's `sentences` field.
- **Recording evidence verbatim** (carried over from v1.1). ASC status strings, lookup timestamps and the email-versus-lookup time mismatch were recorded as-is rather than reconciled.

### What Was Inefficient
- **App Store Connect had changed underneath the plan.** The iOS 27 layout moved the iPhone screenshot slot to 6.1"/6.3" (1206x2622). All 4 screenshots captured at 1320x2868 on the Pro Max were rejected, and the set had to be recaptured during submission. A new header/search "creative asset" field also confused the first upload. Review notes were 309 characters over the 4,000 limit, and the live description still had raw `##` markdown from 1.0.x.
- **Copying commands from chat didn't work for the developer.** Asking them to run `!`-prefixed commands failed twice (an image pasted before the `!`, and copy not working). The fix was for the assistant to run the commands itself and use `pbcopy`.
- **Plan wiring after gap closure.** An executor marked REL-04 complete after hand-off line 1, before line 2 existed, and the orchestrator had to revert it.
- **Close tooling repeated v1.1's problems again.** `audit-open` flagged quick task 260816-k8y as a false positive for the third time. `milestone.complete` counted backlog 999.1 as a phase and picked fragment lines ("A11Y-03 API note:") as accomplishments.
- **VoiceOver was deferred twice** (Phase 43, then REL-02e), so A11Y-05 closed as a known gap.

### Patterns Established
- **The assistant runs simulator capture commands and puts App Store Connect texts on the clipboard.** The developer only drives the UI and says when each screen is ready.
- **Pre-entry checks for App Store Connect fields:** review notes `wc -m` ≤ ~3,900, the description as plain text, and screenshot size matched to the slot's "supported sizes" line. These are recorded in `store/submission-log.md` under "Learnings for next submission".
- **Requirements with multi-step evidence (REL-04 lines 1+2) stay pending until the last step lands.** Executors must not mark them complete on partial evidence.

### Key Lessons
1. Treat App Store Connect as a moving target. Re-read the live slot and size requirements at entry time instead of trusting the plan from the previous release.
2. Don't defer an accessibility device check twice. If VoiceOver can't happen in its own phase, schedule it as a named release blocker or accept it explicitly at the start of the release phase.
3. The `gsd-sdk` milestone-close helpers have now needed hand-fixing in three consecutive milestones. Fix the tooling or keep a hand-written MILESTONES template.
4. Requirements frontmatter drift recurred: most Phase 44 SUMMARYs have no `requirements-completed`, and REL-04 was never listed. The audit had to verify it manually.

### Cost Observations
- Model mix: opus for orchestration, audit and close; sonnet for execution, verification and integration checks.
- Sessions: ~5. Engineering was concentrated on 2026-11-08 and 2026-11-09. Most of Phase 44 was human-gated device testing, the App Store Connect entry and the App Review wait.
- Notable: the most human-in-the-loop milestone so far (device runs, screenshots, App Store Connect). Running the commands and handling the clipboard for the developer cut the round-trips noticeably.

---

## Cross-Milestone Trends

### Process Evolution

| Milestone | Sessions | Phases | Key Change |
|-----------|----------|--------|------------|
| v0.0 | ~2 | 6 | First milestone — bottom-up dependency-ordered roadmap (foundation phases before vertical slices), closed with a dedicated verification-only polish phase |
| v0.1 | ~2 | 5 (incl. 1 inserted gap-closure phase) | First milestone to use an inserted decimal phase (10.1) for milestone-audit-driven gap closure, and the first to require on-device physical-hardware verification with fresh Apple developer signing setup |
| v0.2 | ~3 | 2 | First milestone to deliberately skip research/VALIDATION.md/UI-SPEC.md on well-scoped phases, and first to resolve an open `human_needed` verification item at milestone-audit time rather than mid-phase |
| v0.3 | ~1 | 4 | Fastest milestone yet (~1 day); first to have executor agents self-heal a worktree-vs-main dependency gap independently, and first where a human-verify "not seeing it" report was correctly diagnosed as an external (backend deploy) then internal (unmerged worktree) issue rather than the plan's own code |
| v0.4 | ~2 | 3 | First milestone where a phase's own pre-registered threat model (STRIDE register) directly named the exact human-verify failure mode that occurred, cutting a cross-repo-blocker diagnosis to a single `curl` call; requirements-doc-sync staleness recurred for the 4th consecutive milestone |
| v0.5 | ~3 | 5 | First pure release-engineering milestone (zero new product code); first to have an entire phase (24-03) run conversationally as human-only checkpoints rather than any subagent dispatch; first to retroactively backfill VERIFICATION.md files during milestone audit to close a `gaps_found` status; a tooling-version bug (npm lockfile drift) recurred despite being explicitly flagged as a recurrence risk when first fixed |
| v0.6 | ~2-3 | 5 | First pure brand/visual milestone (zero product/UX-flow changes); first use of `Pressable`'s function-form `style` prop for pressed-state visuals; first milestone-close pre-flight audit to flag a false-positive gap (stale `human_needed`/`unknown` status vs. an already-approved HUMAN-UAT.md) rather than a real one; the npm lockfile-drift tooling bug recurred a third time despite being flagged as a fix candidate twice before |
| v1.0 | ~4-5 | 6 | First public App Store release (Ready for Distribution). First milestone where a recurring tooling bug was fixed by a durable artifact (Node pin) rather than re-flagged. First single-PR merge to `main` after four milestones off-main. Verification backfill again needed at close (Phases 30, 32) |
| v1.1 | ~3 | 4 | First deadline-driven infrastructure milestone (forced host move). First App Store update (1.0.1), shipped five days early. First milestone worked directly on `main`. First droppable phase, scheduled into the App Review wait. Nyquist and requirements-frontmatter drift recurred |
| v1.2 | ~5 | 5 | First feature milestone shipped as an App Store update (1.1.0) with new content types. First release-phase gap closure (3 plans: fix, rebuild, rerun) before App Review. First milestone closed with an accepted known gap (A11Y-05). The App Store Connect layout change (iOS 27) forced screenshot recapture mid-submission |

### Cumulative Quality

| Milestone | Tests | Coverage | Zero-Dep Additions |
|-----------|-------|----------|-------------------|
| v0.0 | 122 | Not measured via coverage tool this milestone | 0 (native `fetch`/`Share` used instead of axios/expo-sharing/react-native-share by design) |
| v0.1 | 150 | Not measured via coverage tool this milestone | 0 (no new npm packages added across all 5 phases, including Phase 10.1) |
| v0.2 | 155 | Not measured via coverage tool this milestone | 1 (eslint/eslint-config-expo — resolves carried-over v0.0 tech debt, auto-scaffolded during milestone audit, confirmed with user before committing) |
| v0.3 | 192 | Not measured via coverage tool this milestone | 0 (new `src/learning/` module built entirely on existing Zod/TypeScript stack, no new npm packages) |
| v0.4 | 251 | Not measured via coverage tool this milestone | 0 (new `src/productFeedback/` module built entirely on existing Zod/TypeScript stack, no new npm packages) |
| v0.5 | 251 | Not measured via coverage tool this milestone | 2 devDependencies (`@resvg/resvg-js`, `sharp` for the icon pipeline) + `eas-cli` pinned as a devDependency (deliberate tradeoff, D-04) — zero application-code dependency changes, release-engineering only |
| v0.6 | 251 | Not measured via coverage tool this milestone | 0 (new `scripts/validate-brand.ts` built entirely on existing `sharp`/TypeScript stack, no new npm packages; `package-lock.json` regenerated to fix drift, not to add a dependency) |
| v1.0 | 261 | Not measured via coverage tool this milestone | 1 build-time devDependency (`linkedom`, approved for id-based SVG parsing); `eas-cli` devDependency removed (quick task 260816-k8y). No application-code dependency changes |
| v1.1 | 277 | Not measured via coverage tool this milestone | 0 (new `src/config/api.ts` and guard test, `scripts/brand-colors.ts` shared module; no new npm packages) |
| v1.2 | 515 | Not measured via coverage tool this milestone | 0 (sentences, question union, panels and blank UI built on the existing Zod/RN stack; no new npm packages) |

### Top Lessons (Verified Across Milestones)

1. Grep before asking — verify whether a field/flag is functionally load-bearing before presenting a user-facing decision about it.
2. Verification-only phases at milestone end are worth budgeting for when the app has hand-authored content or environment-dependent behavior automated tests can't reach.
3. On-device network-fallback testing needs a Release/standalone build, not a Debug dev-client — the dev-client's own Metro dependency can make the wrong thing get tested.
4. Milestone-audit-driven gap closure works best as a properly-planned inserted decimal phase (discuss/plan/execute/verify), with the milestone audit re-run afterward rather than trusted stale.
5. Research/VALIDATION.md/UI-SPEC.md are optional, not default, when a phase's CONTEXT.md already locks exact copy/wording/placement — ask explicitly and log the skip as a Key Decision rather than defaulting to always-run or silently skipping.
6. A `human_needed` phase-verification status is a deferred decision, not a blocker — resolve it explicitly at the next milestone-audit checkpoint with the original evidence, and record the resolution in both HUMAN-UAT.md and VERIFICATION.md.
7. When a human-verify checkpoint reports unexpected behavior, diagnose the live external dependency and whether the code under test is actually merged/running before assuming the plan's own code is broken — both are faster to rule out than re-reading the diff. Check the phase's own threat model/STRIDE register first — a pre-registered risk often names the exact failure mode (confirmed in v0.4).
8. Physical-device build friction (Expo Go incompatibility, CocoaPods podspec-cache drift, stale device-pairing tools) is a recurring, generic cost class across milestones (v0.1, v0.3) — worth a standing runbook rather than re-diagnosing each time.
9. Requirements-doc sync (checkboxes + traceability table) drifts stale incrementally across phases, not just at milestone end — now confirmed in 4 of 5 milestones (v0.1, v0.3, v0.4, and smaller instances elsewhere). This is a structural gap in the phase-close step itself, not an occasional slip — worth an explicit fix at the phase-completion tracking-update step, not left to audit/milestone-close time.
10. `VALIDATION.md` task-status staleness (rows never flipped from "pending" post-execution) is a related but distinct recurring gap, now seen across 4 phases (15 in v0.3; 17, 18, 19 in v0.4) — likely missing from the executor's own close-out checklist.
11. Independent re-verification of a user-reported cross-repo fix (e.g., re-`curl`ing a live endpoint during phase/milestone audit rather than trusting "it works now") is cheap insurance worth doing every time, even when it only corroborates rather than catches something new.
12. A tooling/environment bug fixed once but not made durable (e.g., a lockfile-vs-build-image npm version mismatch fixed manually without a pinned `.nvmrc`/CI guard) will recur — writing "recommend adding X for a future phase" in a SUMMARY is not the same as it actually happening; track it as an explicit Out of Scope/backlog item with an owner, not a passive footnote (confirmed in v0.5, where the exact same lockfile bug cost two separate diagnosis-and-fix cycles).
13. Skipping a phase's formal `gsd-verifier` pass at close time (even for release-engineering phases with no application code) doesn't remove the need for verification — it just relocates the cost to milestone-audit time, where a `gaps_found` status requires explicit user sign-off to resolve even when the underlying work is solid (confirmed in v0.5, Phases 20/22).
14. A tooling/environment bug flagged as a "recommend fixing later" item is not self-enforcing — the npm lockfile-drift bug recurred a third time in v0.6 despite being written down twice in v0.5. If a recurring bug's fix requires a durable artifact (a `.nvmrc`, a CI guard), track it as a scheduled backlog item with an owner and a milestone target, not a passive footnote that gets re-flagged and re-deferred indefinitely.
15. A milestone-close pre-flight audit's structured status flags (`human_needed`, `unknown`) can themselves be stale — always read the actual referenced artifact's content before treating a flagged item as a real open gap; the fix for a false positive is a one-line metadata correction, not a blocker (confirmed in v0.6, where both Phase 28 and 29's HUMAN-UAT.md were already dated-approved despite the audit's status field disagreeing).
16. A recurring tooling bug is fixed when it becomes a scheduled phase with a required artifact, not when it is written down again. The npm lockfile drift recurred 3 times as a footnote and 0 times after v1.0 Phase 30 pinned Node durably (confirmed in v1.0).
17. Merge to `main` at every milestone close. Letting a planning branch run several milestones ahead turns the eventual PR into a huge review and invites conflicts with anything committed directly to `main` (confirmed in v1.0: 434 commits, ROADMAP conflict from a backlog commit).
