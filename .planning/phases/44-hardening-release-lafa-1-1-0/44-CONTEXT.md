# Phase 44: Hardening & Release (Lafa 1.1.0) - Context

**Gathered:** 2026-11-09
**Status:** Ready for planning

<domain>
## Phase Boundary

Ship Lafa 1.1.0, the first release with example sentences and fill-in-the-blank questions (v1.2, Phases 40-43). The phase does four things:

- passes the REL-01 quality gates;
- verifies one EAS production build on TestFlight against the full REL-02 checklist, which also closes Phase 43's four open device UAT items;
- updates the store listing for the new UI, then submits and releases 1.1.0 and records everything verbatim in `store/submission-log.md` (REL-03);
- appends the REL-04 hand-off to the backend repo.

No new app features. The only code or config changes are the version bump and any gap-closure fixes that device checks force.

Cross-repo gate: backend v1.2 has served the full 50-verb / 1,200-slot sentence set since 2026-11-07 (`.planning/BACKEND-HANDOFF-v1.2.md`, backend handoff entry "2026-11-07 — full sentences dataset"). The gate is treated as met, but preflight re-confirms live sentences before submit.

</domain>

<decisions>
## Implementation Decisions

### Carried forward (Phase 38 pattern, not re-discussed)
- Rejection handling (Phase 38 D-06): for an info request or a metadata-only rejection, reply in Resolution Center and resubmit the **same build**. Only a rejection that cites a binary defect triggers a rebuild, as a gap-closure plan. Every Apple message and reply is recorded verbatim.
- `store/submission-log.md` is the history across versions (Phase 38 D-05). Append a `# Lafa v1.1.0` section with the fields entered, the attached build (number + EAS id), the release option, and an ASC status history (verbatim strings with UTC and local timestamps). Then add a Live section with an iTunes lookup table (US + pt storefronts) and a v1.1.0 result table (REL-03, REL-04).
- `What's New` source of truth is `store/metadata/whats-new.txt`, entered verbatim, and the log records that it matches (Phase 38 D-02).

### Store listing & screenshots
- **D-01:** Rewrite the "How it works" section of `store/metadata/description.md` to mention fill-in-the-blank questions and the example sentence with English translation shown after each answer. Leave the other sections of `description.md` as they are. Subtitle, keywords, category, URLs, privacy label, age rating and pricing carry forward unchanged, and the log says "unchanged from 1.0.1".
- **D-02:** Screenshots, 6.9-inch bucket, 1320x2868, no alpha, plain simulator captures per `store/screenshots/README.md`:
  - **retake `02-quiz-locked.png`** as an answered standard question showing the verdict and the example panel;
  - **add `04-*.png`** as an **unanswered** fill-in-the-blank question showing the heading, the blank and the hint line;
  - keep `01-setup.png` and `03-results.png`.
  Capture from a build containing the v1.2 UI with live (remote) content, so sentences appear.
- **D-03:** What's New is benefit-framed in the same style as 1.0.1, with no mention of the backend, e.g. "See every answer in a real Portuguese sentence with an English translation, and practise with new fill-in-the-blank questions." Written to `whats-new.txt`. Claude may refine the wording; the user approves it at the submit checkpoint.
- **D-04:** `store/metadata/review-notes.md` gets two changes:
  - update the "Devices/OS tested" line to the 1.1.0 verification (device, iOS version, build number, plus the simulator used for the smallest-size check);
  - add **one short paragraph** explaining that some questions are fill-in-the-blank, that answers show an example sentence with a translation, and that sentences need the network, so offline the app falls back to the standard quiz with no sentences.
  Everything else stays unchanged.

### Device test matrix (REL-02)
- **D-05:** The only physical device is an **iPhone 14 Pro**. Run the full REL-02 checklist there on the TestFlight build:
  - online 5+5 mix with the example panel on both question types;
  - offline fallback;
  - a 201 quiz feedback from a blank question;
  - Results and share unchanged;
  - VoiceOver.
  Cover the **smallest supported iPhone (iPhone SE 3rd gen size) in the iOS Simulator** with a local release build of the same commit, and record it explicitly as simulator coverage (not TestFlight) in evidence and review notes.
- **D-06:** Offline fallback: force-quit the app, turn on airplane mode, then cold launch. Expect the "Using saved content" pill, a standard-only quiz with no blanks and no example panel, and Results working. This mirrors Phase 37 E2E-04. No mid-session online/offline check (unit tests cover snapshot stability).
- **D-07:** Accessibility split:
  - **largest Dynamic Type on the smallest-size simulator**: clipping, Next reachable, and reveal scroll after the card grows (Phase 43 UAT 3 / WR-01);
  - **VoiceOver on the 14 Pro**: "blank" read correctly, no answer leaked, pt-PT/en voice switching, and the post-answer announcement (Phase 43 UAT 1-2).
- **D-08:** If RN 0.86 ignores `accessibilityLanguage`, or "blank" is unintelligible under the pt-PT voice, **document it and do not block**, consistent with Phase 43 D-14 and A11Y-05. The D-10 split-label fallback becomes a backlog item.
- **D-09:** Record the evidence in **`44-EVIDENCE.md`**, modeled on `37-EVIDENCE.md`. Each check gets one row with device/simulator, iOS version, build number, result and timestamp. Phase 43's `43-HUMAN-UAT.md` items 1-4 are closed by referencing those rows (item 4 is the live blank-question Report a problem, which returns 201).

### Build & version flow
- **D-10:** Bump **both** `app.json` `expo.version` and `package.json` `version` to `1.1.0`, and keep `package-lock.json`'s root `version` fields in sync. Do **not** touch `ios.buildNumber` or `expo.slug` (CLAUDE.md: EAS owns build numbers remotely, and the slug is deliberate).
- **D-11:** Go **straight to EAS production**, then TestFlight, the same way 1.0.1 shipped (Phase 37). No preview build. The TestFlight build that passes REL-02 is the exact build submitted. Run the REL-01 gates (`npm test`, `npm run typecheck`, `npm run lint`, `npm run validate-brand`) and `npm run preflight`, including live sentences presence, before `eas build`. Use Node 22.23.2.
- **D-12:** If a device check fails with a real bug (not a documented a11y limitation), write a **gap-closure plan**, fix the bug, and make a new production build (next remote build number). Rerun **only the affected checks plus a smoke test** on the new build. The evidence file records both builds, and the submitted build is the final one.

### Release options & hand-off
- **D-13:** The release option is **"Automatically release this version" with phased release ON** (7-day rollout). This differs from 1.0.1's D-07: there is no Oregon-drain urgency, and this is the largest UI change so far. Record the phased-release setting in the log.
- **D-14:** Phase 44 and REL-03 **close at "Ready for Distribution"**, once the public iTunes lookup shows 1.1.0. Record the phased-rollout state at close. Don't wait for the 7-day rollout to finish.
- **D-15:** Write the REL-04 hand-off as `**Status YYYY-MM-DD (mobile):** ...` lines appended **under the existing "2026-11-07 — full sentences dataset" entry** in `../portuguese-verb-backend/docs/mobile-handoff.md`. Don't add a new mobile-authored section.
- **D-16:** The hand-off has **two status lines**, mirroring HAND-01/HAND-02.
  - **Line 1, when the TestFlight build is verified:**
    - the spacing/join contract as consumed;
    - the authoring cues mobile relies on: explicit subject and time cues, no sentence-initial blanks, no repeated form, NFC;
    - a **fresh live payload measurement** from preflight (size and fetch time against the 15s `TIMEOUT_MS`), next to the backend's figures and Phase 40's record.
  - **Line 2, at Ready for Distribution:** release status, meaning version, build, live date and the phased-release state.
- **D-17:** Each hand-off line is a single-file backend commit that bumps `last_updated`, **committed locally and not pushed** (same as Phase 38). The user pushes the backend repo.

### Claude's Discretion
- The exact wording of the description rewrite, What's New, the review-notes paragraph and device line, and both hand-off status lines, within the decisions above.
- The plan split around the build and review waits, for example: gates + version bump + preflight → production build + TestFlight + device evidence + hand-off line 1 → listing/screenshots + submit → review wait / record + hand-off line 2. Also the checkpoint structure.
- The filename of the new blank screenshot, e.g. `04-quiz-blank.png`.
- Whether screenshots are captured from the same commit's local release build or a simulator build. They must show the v1.2 UI with remote content.

</decisions>

<canonical_refs>
## Canonical References

**Downstream agents MUST read these before planning or implementing.**

### Requirements & roadmap
- `.planning/REQUIREMENTS.md` — REL-01..REL-04 (lines ~73-90); also A11Y-01/A11Y-05 device verification still open from Phase 43
- `.planning/ROADMAP.md` §"Phase 44: Hardening & Release (Lafa 1.1.0)" — success criteria 1-4

### Prior release pattern (1.0.1)
- `.planning/milestones/v1.1-phases/37-1-0-1-build-testflight-device-verification/37-EVIDENCE.md` — evidence format to mirror in 44-EVIDENCE.md
- `.planning/milestones/v1.1-phases/37-1-0-1-build-testflight-device-verification/37-0*-PLAN.md` — build → TestFlight → device-check plan shape
- `.planning/milestones/v1.1-phases/38-app-store-release-oregon-gate-hand-back/38-CONTEXT.md` — D-02/D-05/D-06/D-12 carried forward
- `store/submission-log.md` — multi-version log; append `# Lafa v1.1.0` in the v1.0.1 section's format

### Open device items to close
- `.planning/phases/43-fill-in-the-blank-ui/43-HUMAN-UAT.md` — 4 pending tests folded into REL-02
- `.planning/phases/43-fill-in-the-blank-ui/43-CONTEXT.md` — D-10 (blank label + fallback), D-14 (document-don't-block)
- `.planning/phases/43-fill-in-the-blank-ui/43-VERIFICATION.md` — open items (WR-02 optional hardening, live report not done)

### Store metadata
- `store/metadata/description.md` — "How it works" to rewrite (D-01)
- `store/metadata/whats-new.txt` — replace with 1.1.0 text (D-03)
- `store/metadata/review-notes.md` — device line + v1.2 paragraph (D-04)
- `store/screenshots/README.md` — capture contract (6.9-inch, 1320x2868, no alpha, prebuild --clean)

### Backend hand-off & payload
- `../portuguese-verb-backend/docs/mobile-handoff.md` — "2026-11-07 — full sentences dataset" entry to append status lines under (D-15)
- `.planning/BACKEND-HANDOFF-v1.2.md` — backend v1.2 contract, join rule, authoring cues
- `.planning/phases/40-sentences-data-plumbing-contract/40-CONTRACT-RECORD.md` — Phase 40 payload/fetch-time record to compare the fresh measurement against
- `scripts/preflight.ts` — live smoke test incl. sentences parity; source of the fresh measurement

### Build config
- `app.json`, `package.json`, `package-lock.json` — version bump (D-10)
- `eas.json` — production profile (`autoIncrement`, `appVersionSource: remote`, node 22.23.2), `submit.production.ios.ascAppId`
- `CLAUDE.md` — slug and buildNumber are deliberate; do not change

</canonical_refs>

<code_context>
## Existing Code Insights

### Reusable Assets
- `npm run preflight` (`scripts/preflight.ts`): already probes `/health`, `/content/verbs`, sentences live parity and both feedback POSTs. Reuse it for the pre-build gate and the fresh payload measurement (it may need to print size and timing if it doesn't already).
- `npm run validate-brand`: the REL-01 gate, already green.
- The EAS production profile is unchanged since 1.0.1 and is known to work (builds 6 and 8).

### Established Patterns
- Release phases split into a build/TestFlight/evidence plan, a submit plan and a wait/record plan, with human checkpoints at TestFlight install, ASC entry and each status transition.
- Every ASC status string is recorded verbatim with UTC and local time. Unobserved transitions are marked "not observed" rather than guessed.
- Backend repo commits are single-file, bump `last_updated`, and are never pushed by plans.

### Integration Points
- The `app.json` version feeds `Constants.expoConfig?.version`, which becomes `appVersion` in both feedback payloads. The 201 blank-question feedback on device should show `appVersion: "1.1.0"`.
- `app/quiz.tsx` reveal block: WR-02 from Phase 42 (explanation inside the measured block) is already fixed. Phase 43's WR-02 (pure helper for the modal-props mapping) is still open, is optional hardening, and is not in scope unless a device check exposes a leak.

</code_context>

<specifics>
## Specific Ideas

- The new screenshot 02 shows the example panel after a standard answer. The new 04 shows an unanswered blank, so the two together show both new features without duplicating each other.
- Phased release was chosen deliberately, as a safety net for the largest UI change. Pause or "release to all" remain manual options in ASC.

</specifics>

<deferred>
## Deferred Ideas

- D-10 split-label VoiceOver fallback (pt-PT before/after plus an `en` "blank"). Promote to backlog only if the device check finds "blank" unintelligible.
- Phase 43 WR-02 hardening (extract the question → ReportFeedbackModal props mapping into a tested pure helper). Optional, post-release.
- Physical small-iPhone testing. Not available now; simulator coverage stands in.
- Existing future requirements stay deferred: per-question-type `/events` scores (999.1), question type in the report message, renaming "Next" to "Continue", and revisiting the hint line.

</deferred>

---

*Phase: 44-hardening-release-lafa-1-1-0*
*Context gathered: 2026-11-09*
