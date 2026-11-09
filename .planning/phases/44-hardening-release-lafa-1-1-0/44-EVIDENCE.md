# Phase 44 Evidence — Lafa 1.1.0

This document records the build, TestFlight install, device/simulator verification and backend handoff for Lafa 1.1.0. It must contain no Apple ID, tester email, device UDID, credentials or API keys.

## Pre-build gates

Gate commit SHA: `<sha>`
Gate time (UTC): <ISO Z>

| Gate | Command | Result |
|------|---------|--------|
| typecheck | `npm run typecheck` | pending |
| lint | `npm run lint` | pending |
| test | `npm test` | pending |
| validate-brand | `npm run validate-brand` | pending |
| expo config | `npx expo config --type public --json` | pending |
| Oregon grep | `grep -rn "portuguese-verb-api.onrender.com" src app scripts app.json eas.json` | pending |
| preflight | `npm run preflight` (https://portuguese-verb-api-fra.onrender.com) | pending |

## REL-01 — EAS production build

| Field | Value |
|-------|-------|
| EAS build id | pending |
| Build number (appBuildVersion) | pending |
| Version | 1.1.0 |
| Profile | production |
| Status | pending |
| gitCommitHash | pending |
| createdAt (UTC) | pending |
| completedAt (UTC) | pending |
| Build page | pending |

Provenance: _Pending (plan 44-03)_

## REL-02 — TestFlight install

_Pending (plan 44-03)_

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

_Pending (plan 44-03)_ If D-12 gap closure produces a second build, both builds are listed here and the submitted build is the final one.

## Phase 44 result

_Pending (plan 44-09)_

| Requirement | Verdict | Section |
|-------------|---------|---------|
| REL-01 | pending | pending |
| REL-02 | pending | pending |
| REL-03 | pending | pending |
| REL-04 | pending | pending |
