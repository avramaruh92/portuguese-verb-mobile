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

## REL-01 — EAS production build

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

## REL-02a — Online 5+5 mix and example panel (iPhone 14 Pro)

_Pending (plan 44-04)_

## REL-02b — Blank question Report a problem returns 201 (iPhone 14 Pro)

_Pending (plan 44-04)_

## REL-02c — Results and share unchanged (iPhone 14 Pro)

_Pending (plan 44-04)_

## REL-02d — Offline fallback, cold launch in airplane mode (iPhone 14 Pro)

_Pending (plan 44-04)_

## REL-02e — VoiceOver (iPhone 14 Pro)

_Pending (plan 44-04)_

## REL-02f — Smallest size and largest Dynamic Type (simulator coverage, not TestFlight)

_Pending (plan 44-05)_

## Fresh payload measurement

_Pending (plan 44-06)_

## Device matrix

_Pending (plan 44-05)_

| Check | Device or simulator | iOS | Build | Result | Timestamp (UTC) |
|-------|---------------------|-----|-------|--------|-----------------|
| REL-02a | pending | pending | pending | pending | pending |
| REL-02b | pending | pending | pending | pending | pending |
| REL-02c | pending | pending | pending | pending | pending |
| REL-02d | pending | pending | pending | pending | pending |
| REL-02e | pending | pending | pending | pending | pending |
| REL-02f | pending | pending | pending | pending | pending |

## HAND-01 — Backend handoff status line

_Pending (plan 44-06)_

| Field | Value |
|-------|-------|
| Backend repo | pending |
| Backend commit | pending |
| Commit date | pending |
| File | pending |

## 43-HUMAN-UAT closure map

_Pending (plan 44-05)_

| Item | Title | Closed by section |
|------|-------|-------------------|
| 1 | VoiceOver reads the unanswered blank card | REL-02e |
| 2 | pt-PT / en voice switching and blank intelligibility | REL-02e |
| 3 | Dynamic Type at largest size on smallest iPhone | REL-02f |
| 4 | Live Report a problem from a blank question | REL-02b |

## Builds

| # | Build number | EAS id | Commit | Purpose |
|---|---|---|---|---|
| 1 | 9 | 89421600-c208-4dc1-ae12-c99f387d13d3 | aeea6ef | candidate |

If D-12 gap closure produces a second build, both builds are listed here and the submitted build is the final one.

## Phase 44 result

_Pending (plan 44-09)_

| Requirement | Verdict | Section |
|-------------|---------|---------|
| REL-01 | pending | pending |
| REL-02 | pending | pending |
| REL-03 | pending | pending |
| REL-04 | pending | pending |
