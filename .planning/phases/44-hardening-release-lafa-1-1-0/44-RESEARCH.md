# Phase 44: Hardening & Release (Lafa 1.1.0) - Research

**Researched:** 2026-11-09
**Domain:** Expo/EAS iOS release, TestFlight device verification, App Store Connect submission, cross-repo hand-off
**Confidence:** HIGH (repo state verified by running commands); MEDIUM for ASC UI strings (not verifiable offline, mirror Phase 37/38 logs)

## User Constraints (from CONTEXT.md)

### Locked Decisions
Copied in summary form; the planner MUST read `44-CONTEXT.md` D-01..D-17 verbatim.
- Carried from Phase 38: info-request/metadata-only rejection -> reply in Resolution Center and resubmit the SAME build; only a binary defect triggers rebuild (gap-closure plan). Record every Apple message verbatim. `store/submission-log.md` appends a `# Lafa v1.1.0` section (fields, build number + EAS id, release option, status history with UTC + local), then Live section (iTunes lookup US + pt) and result table. `store/metadata/whats-new.txt` is the What's New source of truth.
- D-01 rewrite only "How it works" in `description.md`. D-02 screenshots 6.9", 1320x2868, no alpha: retake `02-quiz-locked.png` (answered standard question with example panel), add `04-*.png` (unanswered blank question with heading, blank, hint), keep 01 and 03. D-03 What's New benefit-framed, no backend mention, user approves at submit checkpoint. D-04 review-notes: update device line + ONE short paragraph on fill-in-the-blank/example sentences needing network.
- D-05 only physical device is iPhone 14 Pro; smallest size (iPhone SE 3rd gen) covered in Simulator with local release build of same commit, recorded as simulator coverage. D-06 offline = force-quit, airplane mode, cold launch. D-07 largest Dynamic Type on small simulator; VoiceOver on 14 Pro. D-08 document-don't-block for `accessibilityLanguage`/"blank" intelligibility. D-09 evidence in `44-EVIDENCE.md` modeled on `37-EVIDENCE.md`; closes `43-HUMAN-UAT.md` items 1-4 by reference.
- D-10 bump `app.json expo.version` and `package.json version` to 1.1.0, keep `package-lock.json` root versions in sync; never touch `ios.buildNumber` or `expo.slug`. D-11 straight to EAS production then TestFlight; run gates + preflight first; Node 22.23.2. D-12 real bug -> gap-closure plan, new build, rerun affected checks + smoke.
- D-13 "Automatically release this version" + phased release ON. D-14 close at "Ready for Distribution" once iTunes lookup shows 1.1.0; record phased state; do not wait 7 days. D-15..D-17 hand-off as two `**Status YYYY-MM-DD (mobile):**` lines appended under the "2026-11-07 — full sentences dataset" entry; single-file backend commits bumping `last_updated`, committed locally, NOT pushed.

### Claude's Discretion
Wording of description/What's New/review-notes/hand-off lines; plan split and checkpoint structure; name of the new screenshot (e.g. `04-quiz-blank.png`); whether screenshots come from the same-commit local release build or a simulator build (must show v1.2 UI with remote content).

### Deferred Ideas (OUT OF SCOPE)
D-10 split-label VoiceOver fallback; Phase 43 WR-02 pure-helper hardening; physical small-iPhone testing; 999.1 per-type scores, question type in report message, "Next" rename, hint-line revisit.

<phase_requirements>
## Phase Requirements

| ID | Description | Research Support |
|----|-------------|------------------|
| REL-01 | test/typecheck/lint/validate-brand pass | All four verified green today (see Gate Baseline) |
| REL-02 | Device checks on TestFlight build incl. smallest size | Simulator recipe, device matrix, UAT mapping, evidence format below |
| REL-03 | EAS production build, submit, release, verbatim log | Build/submit commands, ASC mechanics, log template below |
| REL-04 | Backend hand-off entry | Hand-off structure, preflight measurement, commit rules below |
</phase_requirements>

## Summary

This is a pure release phase. Repo state is clean and release-ready: all four REL-01 gates are green today on Node 22.23.2 (the pinned version, installed under nvm alongside v25.0.0 which is the default shell Node), and `npm run preflight` already passes 5/5 including live sentences parity. No code change is required except the version bump. `scripts/preflight.ts` ALREADY covers D-11 (sentences presence/parity: `checkSentencesParity` deep-equals live vs the pinned v1.2 fixture and fails if sentences are missing or differ) and D-16 (it prints decoded bytes and fetch ms for the parity fetch, e.g. `260654 B decoded in 209ms`; `/content/verbs` status check prints its own ms against the 15,000 ms budget). No preflight change is needed; the planner should NOT plan one.

The only real gaps are environmental: there is no iPhone SE simulator device yet (must be created with `xcrun simctl create`), the installed simulator runtimes top out at iOS 26.5 (Xcode 26.6) while the 14 Pro runs iOS 27.0.1, and a stale `ios/` directory exists (named "Lafa", gitignored) that must be regenerated with `prebuild --clean`. Everything else mirrors Phase 37/38 almost 1:1.

**Primary recommendation:** Four plans mirroring 37/38: (1) gates + version bump + preflight + EAS production build + submit to TestFlight; (2) device/simulator evidence (`44-EVIDENCE.md`) + hand-off line 1; (3) store listing edits + screenshots + submit for review (user checkpoints); (4) review wait, live record, hand-off line 2, UAT closure.

## Architectural Responsibility Map

| Capability | Primary Tier | Secondary Tier | Rationale |
|------------|-------------|----------------|-----------|
| Quality gates, version bump | Repo / CI-local | — | package/app config only |
| Build + signing | EAS cloud | ASC (processing) | remote autoIncrement owns build number |
| Device verification | Physical device + Simulator | — | human checks, no automated e2e exists |
| Sentence payload presence | Backend API (live) | preflight script | mobile only consumes; preflight is the gate |
| Listing/review/release | App Store Connect (manual UI) | store/ docs as source of truth | no ASC API automation in repo |
| Hand-off | Backend repo docs | — | local commit only |

## Standard Stack

No new packages. This phase installs nothing. Tooling already present: `eas-cli` (global under nvm Node 25 path; `cli.version >= 21.1.0`), Xcode 26.6, `sharp` (devDependency, for alpha removal), `sips`, `xcrun simctl`. **Package Legitimacy Audit:** not applicable, no external packages are added. [VERIFIED: package.json, shell]

## Gate Baseline (REL-01), run 2026-11-09 [VERIFIED: ran commands]

| Gate | Node 25.0.0 (default shell) | Node 22.23.2 (pinned, via `~/.nvm/versions/node/v22.23.2/bin`) |
|------|------|------|
| `npm test` | 33 suites / 510 tests passed | 33 suites / 510 tests passed |
| `npm run typecheck` | exit 0 | exit 0 |
| `npm run lint` | exit 0 | exit 0 |
| `npm run validate-brand` | 40/40 | 40/40 |
| `npm run preflight` | not run | 5/5: /health 200 284ms; /content/verbs 200 397ms; parity "50 sentence verbs / 1200 slots match fixture; 260654 B decoded in 209ms"; /feedback 201 118ms; /product-feedback 201 93ms |

Notes: the default shell is Node 25.0.0, so plans must `export PATH=$HOME/.nvm/versions/node/v22.23.2/bin:$PATH` (or `nvm use`) before gates and `eas build` (EAS itself uses `build.production.node` 22.23.2 in the cloud). Preflight prints a harmless Node `MODULE_TYPELESS_PACKAGE_JSON` warning on 22.23.2; ignore. Gate counts are the baseline for the evidence file (Phase 37 recorded 23/277).

Version-bump gates: after bump, `npx expo config --type public --json` should show `version: 1.1.0` and `ios.bundleIdentifier: com.avram.aruh.lafa` (Phase 37 did this).

## Version Bump Touchpoints (D-10) [VERIFIED: grep]

| File | Field | Current | Target |
|------|-------|---------|--------|
| `app.json` | `expo.version` | `1.0.1` | `1.1.0` |
| `package.json` | `version` (line 4) | `1.0.0` (already behind app.json) | `1.1.0` |
| `package-lock.json` | root `version` (line 3) | `1.0.0` | `1.1.0` |
| `package-lock.json` | `packages[""].version` (line 9) | `1.0.0` | `1.1.0` |

Do NOT touch: `app.json expo.slug` (`portuguese-verb-mobile`), `ios.buildNumber` (`"1"`), `package.json name`, `eas.json`. Prefer `npm version 1.1.0 --no-git-tag-version` (updates package.json + both lock fields atomically), then hand-edit `app.json`. Verify with `git diff --stat` that only these three files changed. `Constants.expoConfig.version` -> feedback `appVersion` becomes `1.1.0` (check this in the 201 blank-question evidence; the 201 response returns the persisted row with `appVersion`, visible only if the UI shows it, so the evidence for appVersion may need backend-side confirmation or can be recorded as "201 success state"; do not over-promise).

## Preflight Findings (D-11 / D-16) [VERIFIED: scripts/preflight.ts read + run]

- Sentences presence/parity: YES, `checkSentencesParity` (fails if counts differ, with reasons; compares to `__tests__/fixtures/content-verbs-v1.2.sample.json`).
- Payload size: YES, parity check prints `Buffer.byteLength(liveText)` = decoded bytes (260,654 B today = backend's identity figure; gzip 35,713 / br 39,195 are backend figures on the wire).
- Fetch time: two figures. `/content/verbs` status check prints total ms (397 ms), and the parity check prints ms to read the body (209 ms; includes a second fetch). The 15 s budget is enforced only on the status check. Use the `/content/verbs ... in Nms` figure for D-16 "fetch time against 15s TIMEOUT_MS" and the parity line for size.
- Compare to Phase 40 record (`40-CONTRACT-RECORD.md`): 2026-11-08 `/content/verbs` 546 ms, parity 260654 B in 87 ms; backend br re-check 39,195 B in 0.317 s (curl with `Accept-Encoding: br`). Node `fetch` negotiates compression automatically, so the reported 260,654 B is DECODED size, not wire size; say so in the hand-off to avoid confusing it with the 39,195 B br figure.
- Recommendation: capture preflight output verbatim (maybe 2-3 runs; first may include cold boot) in `44-EVIDENCE.md`; no script change. Optional on-device parse timing (Phase 40 A4) is deferred to Phase 44 as "optional"; recommend recording it as "not measured" unless trivially observable (cold launch to first quiz question feels instant).
- `__tests__/api-host-guard.test.ts` constraints: fails on Oregon host in src/scripts/app/app.json/package.json/eas.json and asserts `scripts/preflight.ts` BASE_URL equals `API_BASE_URL`. Any preflight edit must keep the Frankfurt literal and must not import `src/config/api.ts`. Since no edit is needed, risk is nil. Also the host guard scans package.json, so the version bump must not introduce the Oregon string (it won't).

## Architecture Patterns (release flow)

```
gates (Node 22.23.2) -> version bump commit -> preflight -> eas build --platform ios --profile production
   -> EAS FINISHED (record id, buildNumber, gitCommitHash, timestamps)
   -> eas submit --platform ios --profile production --id <buildId>  (no --auto-submit, as in 37)
   -> ASC build "Ready to Submit"/processed -> TestFlight install on iPhone 14 Pro
   -> device checks (14 Pro) + local Release build on SE-3 simulator (same commit)
   -> evidence + hand-off line 1 (backend commit, local)
   -> listing edits + screenshots (6.9") -> ASC: attach build, What's New, notes, release option, phased ON -> Submit for Review
   -> status transitions recorded verbatim -> Ready for Distribution -> iTunes lookup US+pt -> log + hand-off line 2
```

### How Phase 37/38 structured checkpoints (mirror these) [VERIFIED: grep of plans/logs]
- 37-01 auto: gates + evidence "Pre-build gates" table (gate SHA + UTC time, each command with result). 37-02: auto (build), `checkpoint:human-action gate="blocking"` (submit/ASC processing/TestFlight install), auto (record). 37-03: two `checkpoint:human-verify gate="blocking"` (device E2E groups) then auto (record). 37-04 auto: hand-off.
- `37-EVIDENCE.md` sections: Pre-build gates (SHA, UTC), REL-01 EAS build table (id, buildNumber, version, profile, status, gitCommitHash, createdAt/completedAt UTC, build page URL, provenance note that gate SHA vs build commit differ only by `.planning/`), REL-02 TestFlight install table (ASC status verbatim, install date, TestFlight version (build), device + iOS), then per-check E2E sections with device, build, date, times in local WEST with UTC in brackets. Must contain no Apple ID, tester email, UDID, credentials, keys.
- Useful commands for the build table: `eas build:list --platform ios --limit 1 --json --non-interactive` (or `eas build:view <id> --json`) gives id, appBuildVersion, status, gitCommitHash, createdAt, completedAt.
- Log pattern (`submission-log.md` v1.0.1): "Pre-entry local verification" (timestamp, what's-new char count, review-notes grep, preflight output), Build table, "Fields entered" table (What's New, App Review Notes, Attached build, Version release, Phased release, "Other listing fields unchanged"), blockers note, Status history table (columns: Status verbatim | Observed UTC | Observed local | Note, with "not observed" for missed transitions), Live section (live date, release mode, Apple messages, iTunes lookup table at `itunes.apple.com/lookup?bundleId=com.avram.aruh.lafa` with `version` and `currentVersionReleaseDate`), Backend handoff table (repo, commit hash, commit date, file), result table (REL-03/REL-04/HAND). Mirror these headings under `# Lafa v1.1.0` and add: phased-release state, screenshots changed (02 retaken, 04 added), description "How it works" changed, "unchanged from 1.0.1" for other fields.
- 1.0.1 lessons to apply: "Add for Review" stays inactive until Save is clicked on the version page; review notes were left at old text at submit and had to be pasted afterwards, so this time paste review notes, What's New, screenshots and set release option BEFORE Add for Review; phased release checkbox defaulted unchecked in 1.0.1, so now it must be explicitly turned ON and confirmed after submit (re-check as 1.0.1 did).

## App Store Connect mechanics [MEDIUM: partly [ASSUMED] from training, plus 1.0.1 log]

- Version states seen verbatim in the 1.0.1 log: "Prepare for Submission", "Waiting for Review", "In Review", "Ready for Distribution". With release option "Manually release", Apple's state is "Pending Developer Release"; with "Automatically release" it goes straight to "Ready for Distribution" (1.0.1 confirmed; "Pending Developer Release" did not occur). `[ASSUMED]` other strings: "Processing" for builds, "Ready to Submit" is the 1.0.1 recorded build/version string (it appeared as the ASC build status in 37-EVIDENCE).
- Phased release (`[ASSUMED]` from Apple docs knowledge, verify in ASC UI): 7-day automatic update ramp (1%, 2%, 5%, 10%, 20%, 50%, 100%) applies only to automatic updates for existing users; new downloads always get the new version. The version page's Phased Release for Automatic Updates section shows states like "Active" with a "Day N of 7" indicator and options Pause / Release to All Users. Record the exact string observed at close (D-14); mark "not observed" if the section isn't visible. Phased release option is only available for updates (1.0.0 -> 1.1.0 qualifies).
- Because phased release is ON, the iTunes lookup shows 1.1.0 as soon as the version is live for new downloads (as 1.0.1 did: `currentVersionReleaseDate` 2026-10-12T15:13:17Z vs acceptance email 15:08Z). lookup may lag minutes to hours; US storefront is default, pt via `&country=pt`:
  - `curl -s "https://itunes.apple.com/lookup?bundleId=com.avram.aruh.lafa" | jq '.results[0] | {version, currentVersionReleaseDate}'`
  - `curl -s "https://itunes.apple.com/lookup?bundleId=com.avram.aruh.lafa&country=pt" | jq ...`
  - Cache-bust if stale (append `&_=$(date +%s)`).
- Screenshots: App Store Connect accepts up to 10; uploading `04-*` after `03-results.png` or reordering to put blank in position 3 is the user's call; D-02 only says add 04. Recommend order 01, 02, 04, 03? Not decided; default to filename order (01, 02, 03, 04) to match "in that order" log convention, and record the order entered. Replacing 02 in ASC: delete the old one, upload the retaken one.
- Reviewer notes "Devices/OS tested" must reflect actual builds. Note: the existing review-notes text says "an explanation appears after each answer", "10 multiple-choice questions" and "Roughly 50 hand-verified verbs"; the new paragraph should fix the 10-question statement truthfully (quiz now mixes 5 standard + 5 fill-in-the-blank when sentences are available), but D-04 says "Everything else stays unchanged", so keep edits minimal and instead make the one new paragraph clarify "some of the 10 questions are fill-in-the-blank".

## Simulator plan for smallest iPhone (D-05 / D-07) [VERIFIED: simctl on this machine]

Current machine: Xcode 26.6; runtimes iOS 26.2, 26.4, 26.4.1, 26.5; device types include `iPhone SE (3rd generation)`; NO SE device exists yet; three iPhone 17 Pro Max devices exist (Shutdown); `ios/` exists but is stale (gitignored). The 14 Pro is on iOS 27.0.1, the SE simulator can only be iOS 26.5; record this difference explicitly (simulator coverage for layout only).

```bash
export PATH=$HOME/.nvm/versions/node/v22.23.2/bin:$PATH
# create the device once
SE=$(xcrun simctl create "Lafa SE3" com.apple.CoreSimulator.SimDeviceType.iPhone-SE-3rd-generation com.apple.CoreSimulator.SimRuntime.iOS-26-5)
xcrun simctl boot "$SE"; open -a Simulator
# regenerate native project (always, because ios/ is stale) then Release build
npx expo prebuild --clean --platform ios
npx expo run:ios --configuration Release --device "Lafa SE3"
# largest Dynamic Type
xcrun simctl ui "$SE" content_size accessibility-extra-extra-extra-large
xcrun simctl ui "$SE" content_size large      # reset afterwards
# offline check is for the device; simulator uses host network
```
- `xcrun simctl ui <device> content_size <value>` is confirmed in `simctl help ui` (values include `accessibility-extra-extra-extra-large`, the largest, which equals Settings > Accessibility > Larger Text max). Alternative: Simulator Settings app or Xcode Environment Overrides.
- Release build compiles JS into the bundle (no Metro), matching production behaviour. It hits the live API, so the remote 5+5 mix appears. `--device` accepts a name or UDID. If a pod install problem occurs, run `cd ios && pod install`. `expo prebuild --clean` deletes the stale `ios/`; fine since it is gitignored, but it regenerates `Lafa.xcworkspace`; STACK.md notes the old project name differs, so expect a new workspace name.
- Same-commit guarantee: build from the version-bump commit (same as EAS) and record `git rev-parse HEAD` in evidence next to the EAS gitCommitHash.
- Because the smallest-size check in D-07 requires a long sentence to wrap, the tester must pick/restart quizzes until a blank question with a long sentence appears (e.g. selecting tenses/verbs with long sentences such as futuro/imperfeito). There is no deterministic way to force it from UI; allow several Try Again rounds and record the verb/tense/subject seen. `[ASSUMED]` this is acceptable per D-07.
- Screenshots on 6.9": use `iPhone 17 Pro Max` (already present; capture is 1320x2868 per README record). Use `xcrun simctl io booted screenshot <path>` (no alpha per README; Cmd+S in Simulator adds alpha). Then `sips -g pixelWidth -g pixelHeight -g hasAlpha`. If alpha, sharp `removeAlpha()` only (README). Use a Release build (or `npx expo run:ios --configuration Release --device "iPhone 17 Pro Max"`), ensure standard Dynamic Type (`content_size large`), clean status bar (`xcrun simctl status_bar booted override --time 9:41 --batteryState charged --batteryLevel 100 --cellularBars 4 --wifiBars 3`, and `status_bar booted clear` afterwards; `[ASSUMED]` acceptable under "no editing" since it is a simulator state, not image editing), no dev overlay. Update the "Verified capture record" table in `store/screenshots/README.md` and the "Required files and states" table (README currently says exactly three shots per D-11 of an old phase; it must be amended to four).
- Run `npm run validate-brand` before capture (README pre-capture gate).

## Accessibility: `accessibilityLanguage` on RN 0.86 (D-08) [VERIFIED: source grep, device behaviour unverified]

`accessibilityLanguage` is implemented natively in RN 0.86 iOS: referenced in `React/Views/UIView+React.m/.h`, `RCTViewManager.m`, `RCTViewComponentView.mm`, `RCTParagraphComponentAccessibilityProvider.mm` (Fabric text), and `BaseViewConfig.ios.js`. The app uses it in `ExamplePanel.tsx` (pt-PT, en) and `BlankSentenceCard.tsx` (pt-PT x2, en). So the prop is supported; whether VoiceOver actually switches voice depends on installed voices on the device (a pt-PT voice must be downloaded; with only a Brazilian pt voice or none installed the result can differ). Therefore the device check must record: (a) voice for pt-PT elements, (b) voice for the English translation, (c) whether "blank" under pt-PT is intelligible, (d) installed VoiceOver voices if relevant. Outcomes other than "works" are documented, not blocking (D-08, A11Y-05). The `accessibilityLanguage` attribute only affects iOS (VoiceOver/Speak Screen); Simulator VoiceOver is unreliable for voice switching, so the 14 Pro is the authority.

## Don't Hand-Roll

| Problem | Don't Build | Use Instead |
|---------|-------------|-------------|
| Build number tracking | local bump script | EAS remote `autoIncrement` (read via `eas build:list`) |
| Payload measurement | new script/mode | existing `npm run preflight` output |
| Alpha stripping | custom image code | `sharp().removeAlpha()` as README prescribes (`xcrun simctl io` output normally has no alpha) |
| Version sync | manual 3-place edit | `npm version 1.1.0 --no-git-tag-version` + hand-edit app.json |
| Status timestamps | guessing | verbatim + "not observed" |

## Common Pitfalls

1. **Wrong Node.** Default shell is Node 25.0.0; gates pass on both, but EAS/local release builds and evidence should state 22.23.2. Set PATH before running.
2. **package.json version already 1.0.0 vs app.json 1.0.1.** Bump both to 1.1.0 and verify lock fields; a mismatch is cosmetic but D-10 requires sync.
3. **Stale `ios/` dir.** `expo run:ios` reuses it; always `prebuild --clean` (README). Stale display name and bundle id leftovers exist per STACK.md.
4. **Gate SHA vs build commit.** Commit the bump BEFORE `eas build`; EAS builds from the committed tree (uncommitted changes in `.planning/` are fine; record the provenance note like 37). Dirty working tree prompts in `eas build`.
5. **Preflight POSTs real feedback rows** ("preflight smoke test — ignore") each run; limit runs (1 pre-build, maybe 1-2 for the measurement) and note it.
6. **Preflight cold boot.** `/product-feedback` took 9-12 s in earlier runs; still within 45 s budget. A transient FAIL should be rerun, not ignored; a sentences parity FAIL after a legitimate backend change means fixture re-copy, which is out of scope (stop and ask).
7. **Decoded vs wire size confusion** in hand-off (see above).
8. **iOS version mismatch.** 14 Pro on 27.0.1; simulator max 26.5. Record both.
9. **Offline check must be a cold launch in airplane mode** (D-06); toggling mid-session is invalid. A Release/TestFlight build is needed (prefetch + 15 s timeout means fallback appears after up to 15 s if the network hangs; airplane mode fails fast).
10. **Description edit scope.** Only "How it works"; the "What is covered" section says "Roughly 50 hand-verified verbs" and stays.
11. **ASC: Save before Add for Review**, and paste all fields before submit (1.0.1 lessons). Phased release must be switched ON explicitly.
12. **Backend repo commits.** Single-file, bump `last_updated` (currently `"2026-11-07"`), local only, never push. `git -C ../portuguese-verb-backend status` was clean at research time (empty output); re-check before committing. Status lines go under the 2026-11-07 full-sentences entry, which ends after the "Live verification" bullets and before `## 2026-11-05 — sentences pilot`; the older entries show the pattern (`**Status 2026-10-14 (mobile):** ...`, one line each, appended after the entry's last section). Entries are "never edited after publication, except to append a status line".
13. **Review-notes accuracy.** Notes currently say app "makes exactly three outbound calls"; still true. Keep.

## Code Examples

Gate + build sequence:
```bash
export PATH=$HOME/.nvm/versions/node/v22.23.2/bin:$PATH && node -v   # v22.23.2
npm test && npm run typecheck && npm run lint && npm run validate-brand
npm version 1.1.0 --no-git-tag-version   # then edit app.json expo.version
npx expo config --type public --json | grep -E '"version"|bundleIdentifier'
git add app.json package.json package-lock.json && git commit -m "chore(44): bump version to 1.1.0"
npm run preflight
eas build --platform ios --profile production --non-interactive   # no --auto-submit
eas build:list --platform ios --limit 1 --json --non-interactive
eas submit --platform ios --profile production --id <BUILD_ID> --non-interactive
```
(`eas submit` needs ASC credentials/API key already configured from 1.0.1; `[ASSUMED]` still valid. If it prompts, that is a `checkpoint:human-action`.)

Hand-off lines (D-16) shape, from the 1.0.1 precedent:
```
**Status 2026-11-DD (mobile):** Lafa 1.1.0 (build N, EAS build <id>) is verified on TestFlight (iPhone 14 Pro, iOS 27.0.1; smallest size via iPhone SE 3rd gen simulator). Join: `before + verbs[verb].conjugations[tense][subject] + after`, missing slot = ineligible for both blank and explanation. Authoring cues relied on: explicit subject and time cues, no sentence-initial blanks, no repeated form, NFC. Fresh payload: /content/verbs 200 in X ms (budget 15,000 ms), 260654 B decoded, 50 verbs / 1200 slots match fixture; backend figures identity 260654 / gzip 35713 / br 39195 B; Phase 40 record 546 ms.
**Status 2026-11-DD (mobile):** Lafa 1.1.0 (build N) is live on the App Store (Ready for Distribution <date>, automatic release, phased release <state>).
```
Backend commit: edit only `docs/mobile-handoff.md` and `last_updated`; `git -C ../portuguese-verb-backend add docs/mobile-handoff.md && git -C ../portuguese-verb-backend commit -m "docs(handoff): mobile status ..."`; never `git push`.

## Runtime State Inventory
Not a rename/refactor phase. Closest: stale generated `ios/` (gitignored; regenerate), and EAS remote build counter (next number after 8; 1.0.1 shipped as 8, so expect 9 or higher; do not predict, record observed).

## Environment Availability

| Dependency | Required By | Available | Version | Fallback |
|------------|------------|-----------|---------|----------|
| Node 22.23.2 | gates/builds | yes (nvm) | 22.23.2 (default shell 25.0.0) | — |
| eas-cli | build/submit | yes | at `~/.nvm/versions/node/v25.0.0/bin/eas` (global under Node 25; works from either PATH only if PATH includes it) | `npx eas-cli` only with human approval |
| Xcode / simctl | simulator builds, screenshots | yes | Xcode 26.6 (17F113) | — |
| iOS runtimes | simulator | iOS 26.2/26.4/26.4.1/26.5 | max 26.5 | — |
| iPhone SE 3rd gen simulator | smallest-size check | NO device yet | device type available | create with `simctl create` (above) |
| iPhone 17 Pro Max simulator | screenshots (1320x2868) | yes (3 shut-down instances) | — | — |
| Live backend | preflight | yes | 5/5 pass today | — |
| ASC / TestFlight / iPhone 14 Pro | manual | human | — | blocking, user-only |
| Backend repo sibling | hand-off | yes, clean tree | last_updated 2026-11-07 | — |
| jq, curl, sips | lookup, screenshot checks | `sips` macOS built-in; jq/curl `[ASSUMED]` present (verify) | — | python -m json.tool |

**Blocking, no fallback:** human steps (TestFlight install, ASC UI, Apple review time).

## Validation Architecture

### Test Framework
| Property | Value |
|----------|-------|
| Framework | Jest 29 via `jest-expo` ~57; plain unit tests in `__tests__/` |
| Config file | `package.json` `"jest": {"preset": "jest-expo"}` |
| Quick run command | `npm test` (about 4 s, 33 suites / 510 tests) |
| Full suite command | `npm test && npm run typecheck && npm run lint && npm run validate-brand` |

### Phase Requirements -> Test Map
| Req ID | Behavior | Test Type | Automated Command | Exists? |
|--------|----------|-----------|-------------------|---------|
| REL-01 | four gates pass | automated | full suite command above | yes (green) |
| REL-01 | live sentences present/parity + payload | automated (network) | `npm run preflight` | yes |
| REL-01 | version bump correct, slug/buildNumber untouched | automated | `npx expo config --type public --json`; `git diff -- app.json` shows only version; `node -e` check of 3 version fields | add as plan acceptance greps |
| REL-02 | online 5+5 mix + example panel; offline standard-only; 201 blank feedback; Results/share unchanged; VoiceOver; largest Dynamic Type | manual-only (no device automation, no RNTL by project rule) | human-verify checkpoints, rows in `44-EVIDENCE.md` | Wave 0: create `44-EVIDENCE.md` template |
| REL-02 | engine/unit coverage of 5+5 mix, blank fallbacks | automated | `npm test` (e.g. `quiz-engine-mix`, `quiz-blankLabels`) | yes |
| REL-03 | build FINISHED, build id/number recorded, ASC statuses verbatim, iTunes lookup shows 1.1.0 | semi-automated | `eas build:list --json`; `curl itunes lookup` US + pt | n/a |
| REL-03 | What's New length <=4000 and equals file | automated | `wc -m store/metadata/whats-new.txt`; grep log | n/a |
| REL-03 | screenshots 1320x2868 no alpha | automated | `sips -g pixelWidth -g pixelHeight -g hasAlpha store/screenshots/*.png` | yes |
| REL-04 | handoff lines present, last_updated bumped, local commit, not pushed | automated | `grep -c "Status .* (mobile)" docs/mobile-handoff.md`; `git -C ../portuguese-verb-backend log -1 --stat` (1 file); `git -C ../portuguese-verb-backend status -sb` shows ahead of origin | n/a |

### Sampling Rate
- Per task commit: `npm test`
- Per wave merge: full gates + preflight (once)
- Phase gate: gates green, evidence rows complete, log complete, before `/gsd:verify-work`

### Wave 0 Gaps
- [ ] `44-EVIDENCE.md` skeleton modeled on `37-EVIDENCE.md` (pre-build gates, EAS build, TestFlight install, per-check rows, simulator coverage, closure map for 43-HUMAN-UAT 1-4)
- [ ] iPhone SE 3rd gen simulator creation
- No framework install needed.

## Security / Threat Model (release)

| Threat | Mitigation |
|--------|------------|
| Secrets leaked into log/evidence/store docs | `submission-log.md` and evidence must contain no Apple ID, tester email, UDID, credentials, API keys (stated in 37 evidence and log headers); grep before commit |
| Credentials in app | none: no Supabase creds, no `.env`; CLAUDE.md rule unchanged; only public endpoints |
| Preflight side effects | hits only the public Frankfurt API: GETs plus two POSTs of dummy "ignore" rows (appVersion "preflight"); no auth; Oregon host guarded by `api-host-guard.test.ts` |
| Supply chain | no new packages, no `npx --yes`; lockfile change limited to two version fields |
| Wrong build submitted | submitted build id must equal the TestFlight-verified build id; record both |
| Backend repo accidental push | plans must never run `git push` in `../portuguese-verb-backend`; commit single file only; verify `status -sb` ahead-by-N |
| ASC data/privacy drift | privacy label unchanged because no new data collection (blank feedback uses the same `/feedback` fields); state "unchanged from 1.0.1" |
ASVS: V5 input validation unchanged (Zod at boundaries); V9 communications: HTTPS only (ATS `NSAllowsArbitraryLoads` false). No new auth/crypto surface.

## Open Questions

1. **Screenshot order in ASC (01,02,03,04 vs 01,02,04,03).** Recommend filename order; user can reorder; record entered order.
2. **How to prove `appVersion: "1.1.0"` in the 201.** The UI only shows success. Options: record from build config (`expo config`), or ask backend for the row (outside this repo). Recommend recording config evidence and not claiming row-level proof.
3. **Whether `eas submit` credentials still work** (last used for 1.0.1). Planner should make the submit a human-action checkpoint with fallback to Transporter/manual upload only if EAS fails.
4. **Reproducing a long-sentence blank question on SE simulator** (non-deterministic). Allow multiple Try Again rounds; if none long enough, log the longest observed and mark UAT 3 with that caveat.
5. **Phased-release strings** observed at close are unknown until then; record verbatim.

## Assumptions Log

| # | Claim | Section | Risk if Wrong |
|---|-------|---------|---------------|
| A1 | ASC phased release schedule 1/2/5/10/20/50/100% over 7 days; states "Active/Day N of 7", Pause/Release to All | ASC mechanics | log wording only; record observed strings |
| A2 | "Pending Developer Release" only arises on manual release | ASC mechanics | none, record observed |
| A3 | `eas submit` credentials from 1.0.1 still valid | Code Examples | human checkpoint handles |
| A4 | `simctl status_bar override` is acceptable under "no editing" screenshot rule | Simulator plan | user can decline; re-capture plain |
| A5 | jq/curl present | Environment | use python fallback |
| A6 | iTunes lookup may lag after release | ASC mechanics | re-check later, record time |
| A7 | Simulator VoiceOver unreliable for voice switching | Accessibility | device remains authority anyway |

## Sources

### Primary (HIGH)
- Repo files read/run: `44-CONTEXT.md`, `scripts/preflight.ts`, `package.json`, `app.json`, `eas.json`, `store/submission-log.md`, `store/metadata/*`, `store/screenshots/README.md`, `37-EVIDENCE.md`, `37-0*-PLAN.md` (task types), `43-HUMAN-UAT.md`, `40-CONTRACT-RECORD.md`, `../portuguese-verb-backend/docs/mobile-handoff.md`, `REQUIREMENTS.md`
- Executed on this machine: gates, preflight, `xcrun simctl list runtimes/devicetypes/devices`, `simctl help ui`, grep of RN 0.86 sources for `accessibilityLanguage`

### Secondary/Tertiary
- ASC phased-release details: Apple documentation knowledge `[ASSUMED]`, not fetched this session

## Project Constraints (from CLAUDE.md)
- Do not change `expo.slug` (`portuguese-verb-mobile`) or `ios.buildNumber`; `package.json name` stays.
- Use GSD workflow for edits; Node 22.23.2; never embed Supabase credentials; only `GET /content/verbs`, `POST /feedback`, `POST /product-feedback` (+ preflight `/health`).
- Jest tests one file per module under `__tests__/`; no RNTL; no `console.*` in app code; no hex literals outside tokens.
- Update the memory MCP (`save_completion`, etc.) per Completion lifecycle at slice ends.
- Hand-written dashes and style: avoid emoji.

## Metadata
**Confidence:** Standard stack HIGH (nothing new); Architecture HIGH (mirrors 37/38); Pitfalls HIGH/MEDIUM.
**Research date:** 2026-11-09; **Valid until:** about 2026-12-09 (Xcode/ASC UI drift risk is the only decay).
