# Phase 44 Evidence — Lafa 1.1.0

This document records the build, TestFlight install, device/simulator verification and backend handoff for Lafa 1.1.0. It must contain no Apple ID, tester email, device UDID, credentials or API keys.

## Pre-build gates

Gate commit SHA: `ad97d4a`
Gate time (UTC): 2026-11-09T16:29:54Z
Node: v22.23.2

| Gate | Command | Result |
|------|---------|--------|
| typecheck | `npm run typecheck` | exit 0, tsc clean |
| lint | `npm run lint` | exit 0, 0 warnings |
| test | `npm test` | exit 0, 33 suites / 510 tests passed (baseline 33 / 510) |
| validate-brand | `npm run validate-brand` | 40/40 |
| expo config | `npx expo config --type public --json` | version 1.1.0, ios.bundleIdentifier com.avram.aruh.lafa (slug portuguese-verb-mobile, buildNumber "1" unchanged) |
| Oregon grep | `grep -rn "portuguese-verb-api.onrender.com" src app scripts app.json eas.json` | exit 1, no matches |
| preflight | `npm run preflight` (https://portuguese-verb-api-fra.onrender.com) | exit 0, 5/5 passed: /health 200 220ms; /content/verbs 200 399ms; sentences parity "50 sentence verbs / 1200 slots match fixture; 260654 B decoded in 249ms"; /feedback 201 119ms; /product-feedback 201 100ms |

Preflight POSTed 2 dummy rows (appVersion preflight). Single run, no retry needed.

### Gap-closure gates (build 10, D-12)

Gate commit SHA: `a9ed587`
Gate time (UTC): 2026-11-10T22:19:31Z
Node: v22.23.2
Fix: Setup and Results wrapped in ScrollView (REL-02f); no font-scaling cap

| Gate | Command | Result |
|------|---------|--------|
| typecheck | `npm run typecheck` | exit 0, tsc clean |
| lint | `npm run lint` | exit 0, 0 warnings |
| test | `npm test` | exit 0, 34 suites / 515 tests passed (510 baseline + 5 scroll-guard tests) |
| validate-brand | `npm run validate-brand` | 40/40 |
| expo config | `npx expo config --type public --json` | version 1.1.0, ios.bundleIdentifier com.avram.aruh.lafa (slug portuguese-verb-mobile) |
| Oregon grep | `grep -rn "portuguese-verb-api.onrender.com" src app scripts app.json eas.json` | exit 1, no matches |
| preflight | `npm run preflight` (https://portuguese-verb-api-fra.onrender.com) | exit 0, 5/5 passed: /health 200 in 279ms; /content/verbs 200 in 768ms; "50 sentence verbs / 1200 slots match fixture; 260654 B decoded in 118ms"; /feedback 201 in 99ms; /product-feedback 201 in 85ms |

Preflight POSTed 2 dummy rows (appVersion preflight).

## REL-01 — EAS production build

Build 9 below is superseded (REL-02f FAIL, D-12) and is not submitted for App Review; the final build is Build 10.

| Field | Value |
|-------|-------|
| EAS build id | 89421600-c208-4dc1-ae12-c99f387d13d3 |
| Build number (appBuildVersion) | 9 |
| Version | 1.1.0 |
| Profile | production |
| Status | FINISHED |
| gitCommitHash | aeea6eff6dcf465d0d67b1484e286336a2f35e20 |
| createdAt (UTC) | 2026-11-09T16:31:44Z |
| completedAt (UTC) | 2026-11-09T16:38:48Z |
| Build page | https://expo.dev/accounts/avram.aruh/projects/portuguese-verb-mobile/builds/89421600-c208-4dc1-ae12-c99f387d13d3 |

Provenance: gate SHA `ad97d4a`; build commit `aeea6eff6dcf465d0d67b1484e286336a2f35e20`; `git diff --stat ad97d4a aeea6ef -- . ':!.planning' ':!store'` is empty. Started without --auto-submit.

### Build 10 (gap closure, D-12) — final

| Field | Value |
|-------|-------|
| EAS build id | 70db8f09-6e6d-4d7c-b667-3fe8a65b5b2e |
| Build number (appBuildVersion) | 10 |
| Version | 1.1.0 |
| Profile | production |
| Status | FINISHED |
| gitCommitHash | d67a792ece2750406fe43d9026aac97eb448282e |
| createdAt (UTC) | 2026-11-10T22:20:58Z |
| completedAt (UTC) | 2026-11-10T22:26:10Z |
| Build page | https://expo.dev/accounts/avram.aruh/projects/portuguese-verb-mobile/builds/70db8f09-6e6d-4d7c-b667-3fe8a65b5b2e |

Provenance: gap-closure gate SHA `a9ed587`; build commit `d67a792ece2750406fe43d9026aac97eb448282e`; `git diff --stat a9ed587 d67a792 -- . ':!.planning' ':!store'` is empty. Started without --auto-submit. Contains the REL-02f ScrollView fix (44-10).

## REL-02 — TestFlight install

| Field | Value |
|-------|-------|
| Submitted EAS build id | 89421600-c208-4dc1-ae12-c99f387d13d3 (equals REL-01) |
| Submit outcome | submitted via `eas submit --id 89421600-c208-4dc1-ae12-c99f387d13d3` (developer terminal) |
| App Store Connect status | "Ready to Submit" |
| ASC status observed | 2026-11-10 ~21:40 WET [21:40 UTC] |
| Install date | 2026-11-09 (night) |
| TestFlight on device shows | "1.1.0 (9)" (matches REL-01 build number 9) |
| Device | iPhone 14 Pro, latest public iOS (exact version not reported) |

Installed by an internal tester from TestFlight (not a dev/preview build).

Additional install: a second internal tester installed the same build "1.1.0 (9)" from TestFlight on an iPhone 13 Pro on 2026-11-10, latest public iOS (exact version not reported).

Test context: all REL-02a..REL-02e checks below were run by the developer on the iPhone 14 Pro, build 1.1.0 (9) from TestFlight (EAS 89421600-c208-4dc1-ae12-c99f387d13d3), test date 2026-11-09/2026-11-10 (installed 2026-11-09 night; exact test time not reported). A second internal tester also used the app on an iPhone 13 Pro (general testing only; no per-check results reported for it, so no per-check pass is claimed on that device).

### Build 10 install (gap closure, D-12) — final

| Field | Value |
|-------|-------|
| Submitted EAS build id | 70db8f09-6e6d-4d7c-b667-3fe8a65b5b2e (equals REL-01 Build 10) |
| Submit outcome | submitted via `eas submit --id 70db8f09-6e6d-4d7c-b667-3fe8a65b5b2e` (developer terminal) |
| App Store Connect status | "Ready to Submit" |
| ASC status observed | 2026-11-10 ~23:03 WET [23:03 UTC] |
| Install date | 2026-11-10 |
| TestFlight on device shows | "1.1.0 (10)" (matches REL-01 Build 10 number 10) |
| Device | iPhone 14 Pro, iOS 27.0.1 |

Installed by an internal tester from TestFlight (not a dev/preview build). App opened on launch (developer: "worked"); the smoke test is plan 44-12.

Build 9 was not submitted for App Review.

## REL-02a — Online 5+5 mix and example panel (iPhone 14 Pro)

Build: 1.1.0 (9), device: iPhone 14 Pro, iOS: latest public (exact version not reported), date: 2026-11-09/2026-11-10 (time not reported)

- Developer reported "correct": online quiz works with mixed question types, and a wrong answer shows the example panel.
- Exact standard/blank counts and per-type verb examples were not reported.

**Verdict:** PASS

## REL-02b — Blank question Report a problem returns 201 (iPhone 14 Pro)

Build: 1.1.0 (9), device: iPhone 14 Pro, iOS: latest public (exact version not reported), date: 2026-11-09/2026-11-10 (time not reported)

- Developer reported "works as expected": Report a problem submission succeeded.
- Success state shown (only appears on HTTP 201). The 201 status itself was not observed directly; the app's success state was.
- appVersion 1.1.0 is evidenced by expo config in Pre-build gates; row-level appVersion not inspected.

**Verdict:** PASS

## REL-02c — Results and share unchanged (iPhone 14 Pro)

Build: 1.1.0 (9), device: iPhone 14 Pro, iOS: latest public (exact version not reported), date: 2026-11-09/2026-11-10 (time not reported)

- Developer reported "Yes": score shown and share sheet opens.
- Try Again and Back to Setup were not individually reported.

**Verdict:** PASS

## REL-02d — Offline fallback, cold launch in airplane mode (iPhone 14 Pro)

Build: 1.1.0 (9), device: iPhone 14 Pro, iOS: latest public (exact version not reported), date: 2026-11-09/2026-11-10 (time not reported)

- Airplane mode, force-quit, relaunch: developer reported "works as expected" (quiz works, "Using saved content" pill shown).
- No first-attempt problems reported; no retest needed.

**Verdict:** PASS

## REL-02e — VoiceOver (iPhone 14 Pro)

Build: 1.1.0 (9), device: iPhone 14 Pro, iOS: latest public (exact version not reported), date: 2026-11-09/2026-11-10 (time not reported)

- NOT TESTED. The developer could not test VoiceOver because they do not know how to use it, and earlier explicitly agreed to defer it.
- No observations exist for: "blank" reading on the unanswered blank card, post-answer announcement, pt-PT voice, en voice, "blank" intelligibility, installed voices.
- 43-HUMAN-UAT items 1-2 (VoiceOver "blank" reading, pt-PT/en voice) remain OPEN and are not closed by plan 44-04. Per D-07/D-08 this is non-blocking.

**Verdict:** DOCUMENTED — deferred by developer, not tested

## REL-02f — Smallest size and largest Dynamic Type (simulator coverage, not TestFlight)

Simulator: iPhone SE (3rd generation), iOS 26.5, Release build, local (simulator coverage, not TestFlight); physical device iOS is 27.0.1

git rev-parse HEAD: `57132c76a43b93bd5228d6b9f671ef7b70b20c2e`
EAS gitCommitHash: `aeea6eff6dcf465d0d67b1484e286336a2f35e20`
App-code diff between them (`git diff --stat aeea6ef HEAD -- . ':!.planning' ':!store'`) is empty.

Content size: accessibility-extra-extra-extra-large (reset to large afterwards). Tested 2026-11-10 ~22:02-22:03 UTC by the developer.
Verb/tense/subject seen: none — no quiz could be started.

- Step 1 (Setup): text scales and tense chips wrap without truncation, BUT the Start Quiz button and the options below the tense chips (Verb mode, Start Quiz, "Help us improve") do not appear and cannot be reached. The Setup screen does not scroll. Developer: "I can not start a quiz because the start button and other options do not appear because of the text size." Overall look at this size also judged very poor (cosmetic).
- Steps 2-6: not reachable / not tested (quiz cannot be started at this size).

Root cause (code inspection): `app/index.tsx` renders Setup in a fixed `View` (`styles.container`, flex: 1) with no ScrollView, so content below the fold is unreachable at large Dynamic Type. `app/results.tsx` uses the same non-scrolling View pattern (likely same defect for Share / Try Again / Back to Setup; not yet observed). `app/quiz.tsx` already uses a ScrollView. The defect is pre-existing (Setup never had a ScrollView, so 1.0.x is also affected), not a 1.1.0 regression.

**Verdict (first run, build 9 commit 57132c7):** FAIL (real bug, D-12) — superseded by the rerun below

Recommendation: run `/gsd:plan-phase 44 --gaps`. Wrap Setup and Results in a ScrollView (optional cosmetic: cap font scaling on large Setup labels; developer to decide at planning), produce a new EAS build, rerun REL-02f on Lafa SE3 (steps 1-6) plus a TestFlight smoke on the iPhone 14 Pro, and list the new build in "## Builds". REL-02 is NOT passed.

### Rerun after gap closure (build 10 commit)

Simulator: iPhone SE (3rd generation), iOS 26.5, Release build, local (simulator coverage, not TestFlight)

git rev-parse HEAD: `2b12549dfb5b3e1bfe8e8f42da0d5a53faeced9c`
Build 10 gitCommitHash: `d67a792ece2750406fe43d9026aac97eb448282e`
App-code diff between them (`git diff --stat d67a792 HEAD -- . ':!.planning' ':!store'`) is empty.

Content size: accessibility-extra-extra-extra-large (read back before the test; reset to large afterwards). Tested 2026-11-10 ~23:31 UTC by the developer. Font scaling not capped (developer decision); large-size cosmetic look accepted.
Verb/tense/subject of the long blank sentence: not reported by developer.

Developer reply: "rerun pass, smoke pass. I can see the main page can be scrolled in simulator and I run in my phone everything works as expected."

- Step 1 (Setup): pass (developer reported 'rerun pass'); developer explicitly confirmed Setup now scrolls in the simulator.
- Step 2: pass (developer reported 'rerun pass').
- Step 3: pass (developer reported 'rerun pass').
- Step 4: pass (developer reported 'rerun pass').
- Step 5: pass (developer reported 'rerun pass').
- Step 6 (Results: Share Score, Try Again, Back to Setup, Help us improve): pass (developer reported 'rerun pass'). No per-control detail was reported.

**Verdict:** PASS

## REL-02 smoke — build 10 (iPhone 14 Pro, D-12)

Build: "1.1.0 (10)" from TestFlight (EAS 70db8f09-6e6d-4d7c-b667-3fe8a65b5b2e), as confirmed by the developer. Device: iPhone 14 Pro, iOS 27.0.1. Default text size, online. Date: 2026-11-10 ~23:31 UTC.

REL-02a..REL-02d were verified on build 9; per D-12 only the affected check (REL-02f) plus this smoke are rerun on build 10; the fix changes Setup/Results layout only.

- Step 7: pass. Developer: "I run in my phone everything works as expected." No per-item detail was reported beyond this.

**Verdict:** PASS

## Fresh payload measurement

Run: `npm run preflight` (Node 22.23.2), 2026-11-10T23:34:32Z. Lines verbatim:

```
PASS /health -> 200 in 361ms
PASS /content/verbs -> 200 in 350ms
PASS /content/verbs fixture parity -> 50 sentence verbs / 1200 slots match fixture; 260654 B decoded in 77ms
PASS /feedback -> 201 in 105ms
PASS /product-feedback -> 201 in 83ms
5/5 checks passed
```

| Measure | This run | Phase 40 record (2026-11-08) | Backend figures |
|---------|----------|------------------------------|-----------------|
| /content/verbs fetch (ms, budget 15,000) | 350 | 546 | n/a |
| Decoded size (B) | 260654 (parity fetch, 77 ms) | 260654 (87 ms) | identity 260654 |
| Wire size br (B) | not measured by preflight | n/a | 39195 |

Node fetch negotiates compression, so preflight reports decoded bytes, not wire bytes.
On-device parse timing: not measured.

## Device matrix

| Check | Device or simulator | iOS | Build | Result | Timestamp (UTC) |
|-------|---------------------|-----|-------|--------|-----------------|
| REL-02a | iPhone 14 Pro | latest public (version not reported) | 9 | PASS | 2026-11-09/10 (time not reported) |
| REL-02b | iPhone 14 Pro | latest public (version not reported) | 9 | PASS | 2026-11-09/10 (time not reported) |
| REL-02c | iPhone 14 Pro | latest public (version not reported) | 9 | PASS | 2026-11-09/10 (time not reported) |
| REL-02d | iPhone 14 Pro | latest public (version not reported) | 9 | PASS | 2026-11-09/10 (time not reported) |
| REL-02e | iPhone 14 Pro | latest public (version not reported) | 9 | DOCUMENTED (deferred, not tested) | n/a |
| REL-02f | iPhone SE (3rd gen) simulator | 26.5 | local Release of 57132c7 | FAIL (Setup does not scroll; Start unreachable) | 2026-11-10T22:03Z |
| REL-02f (rerun) | iPhone SE (3rd gen) simulator | 26.5 | local Release of 2b12549 (build 10 commit d67a792 app code) | PASS | 2026-11-10T23:31Z |
| Smoke (build 10) | iPhone 14 Pro | 27.0.1 | 10 | PASS | 2026-11-10T23:31Z |

## HAND-01 — Backend handoff status line

| Field | Value |
|-------|-------|
| Backend repo | portuguese-verb-backend, branch main |
| Backend commit | 1e5ffaa (1e5ffaa7b154dceba6dfb976709cfe07203ea458) |
| Commit date | 2026-11-10 |
| File | docs/mobile-handoff.md (single-file commit; also bumps last_updated to 2026-11-10) |

> **Status 2026-11-10 (mobile):** Lafa 1.1.0 (build 10, EAS build 70db8f09-6e6d-4d7c-b667-3fe8a65b5b2e; the final build 10, not build 9) is verified on TestFlight (iPhone 14 Pro, iOS 27.0.1; smallest size via iPhone SE 3rd gen simulator, iOS 26.5). Join consumed as documented: `before + verbs[verb].conjugations[tense][subject] + after`; a missing slot makes that cell ineligible for both the blank question and the example. Authoring cues mobile relies on: explicit subject and time cues, no sentence-initial blanks, no repeated form, NFC. Fresh payload (preflight 2026-11-10T23:34:32Z): /content/verbs 200 in 350 ms (budget 15,000 ms); 50 sentence verbs / 1200 slots match the v1.2 fixture; 260654 B decoded (Node fetch decompresses; backend wire figure br 39195 B, identity 260654 B); Phase 40 record 546 ms. Mobile will append a second status line at Ready for Distribution.

Committed locally in portuguese-verb-backend; not pushed by this plan. Ahead count before: 1, after: 2.

## 43-HUMAN-UAT closure map

| Item | Title | Closed by section | Verdict |
|------|-------|-------------------|---------|
| 1 | VoiceOver reads the unanswered blank card | REL-02e | NOT closed — deferred, not tested |
| 2 | pt-PT / en voice switching and blank intelligibility | REL-02e | NOT closed — deferred, not tested |
| 3 | Dynamic Type at largest size on smallest iPhone | REL-02f (rerun) | PASS — closed after gap closure (build 10 commit) |
| 4 | Live Report a problem from a blank question | REL-02b | PASS |

## Builds

| # | Build number | EAS id | Commit | Purpose |
|---|---|---|---|---|
| 1 | 9 | 89421600-c208-4dc1-ae12-c99f387d13d3 | aeea6ef | candidate — superseded (REL-02f FAIL), not submitted for review |
| 2 | 10 | 70db8f09-6e6d-4d7c-b667-3fe8a65b5b2e | d67a792 | final — gap closure (REL-02f fix), the submitted build |

The submitted build is row 2 (final).

## Phase 44 result

| Requirement | Verdict | Section |
|-------------|---------|---------|
| REL-01 | PASS | Pre-build gates, REL-01 |
| REL-02 | PASS | REL-02..REL-02f (REL-02e DOCUMENTED, deferred, not tested) |
| REL-03 | PASS | store/submission-log.md # Lafa v1.1.0 |
| REL-04 | PASS | HAND-01 (1e5ffaa) + submission-log HAND-02 (1ff94b5) |
