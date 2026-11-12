---
phase: 44-hardening-release-lafa-1-1-0
verified: 2026-11-12T23:00:00Z
status: passed
score: 4/4 requirements verified (REL-02 with one documented, developer-accepted deferral)
overrides_applied: 1
overrides:
  - must_have: "REL-02e VoiceOver reads blank / pt-PT and en voices verified on a real device"
    reason: "Developer deferred VoiceOver testing (does not use VoiceOver); D-07/D-08 make it non-blocking and it is documented in 44-EVIDENCE.md REL-02e; 43-HUMAN-UAT items 1-2 and A11Y-05 stay open"
    accepted_by: "developer (per 44-EVIDENCE.md D-07/D-08)"
    accepted_at: "2026-11-10"
---

# Phase 44: Hardening & Release (Lafa 1.1.0) Verification Report

**Phase Goal:** Lafa 1.1.0 with example sentences and fill-in-the-blank questions is verified on real devices and live on the App Store
**Status:** passed (one documented deferral, see warnings)
**Re-verification:** No

## Observable Truths

| # | Truth | Status | Evidence |
|---|-------|--------|----------|
| 1 | REL-01: test/typecheck/lint/validate-brand pass | VERIFIED | 44-EVIDENCE.md gates table (510 tests, 40/40 brand, preflight 5/5); package.json and app.json both read 1.1.0; slug and buildNumber unchanged |
| 2 | REL-02: real-device checks (5+5 mix and panel, blank-question report 201, results/share, offline fallback, Dynamic Type on smallest size) | VERIFIED | REL-02a-d PASS on iPhone 14 Pro; REL-02f first run FAIL (real bug), fixed in build 10, rerun PASS on SE3 simulator plus build 10 smoke PASS. Smallest size is simulator coverage, labelled as such |
| 3 | REL-02 VoiceOver part | PASSED (override) | REL-02e "DOCUMENTED, not tested", deferred by developer |
| 4 | REL-03: built with EAS production, submitted, live, recorded verbatim | VERIFIED | Build 10 id 70db8f09..., FINISHED, commit d67a792 with empty app-code diff vs gate; build 9 superseded and not submitted. Live lookup run now: US and pt both return version 1.1.0, currentVersionReleaseDate 2026-11-12T20:29:26Z, release notes equal store/metadata/whats-new.txt. submission-log has Status history, Live, result table |
| 5 | REL-04: hand-off entry in backend mobile-handoff.md | VERIFIED | Backend git log shows 1e5ffaa and 1ff94b5 (single-file commits), repo "ahead 3" (local, not pushed, D-17). File lines 50 and 52 contain both status lines, with join contract, authoring cues, payload measurement and release status |

**Score:** 4/4 requirements (REL-02 partial on VoiceOver only)

## Artifacts

| Artifact | Status | Details |
|----------|--------|---------|
| 44-EVIDENCE.md | VERIFIED | All sections populated, Builds table, closure map |
| store/submission-log.md | VERIFIED | v1.1.0 section, fields, deviations, status history |
| store/screenshots/01-04 | VERIFIED | All four 1206x2622, colour type 2 (RGB, no alpha); supersession of 1320x2868 documented |
| store/metadata/whats-new.txt | VERIFIED | Matches the live App Store release notes |
| ../portuguese-verb-backend/docs/mobile-handoff.md | VERIFIED | Two "Lafa 1.1.0" status lines |

## Judged Deviations

- REL-02e VoiceOver deferred: accepted as override; it is part of REL-02's text and leaves A11Y-05 unchecked in REQUIREMENTS.md (consistent).
- Screenshot resize to 1206x2622 (iPhone 17 Pro): driven by ASC slot; recorded; no requirement broken.
- Phased release: set ON at submission, post-release state unconfirmed. Not a requirement of REL-03 beyond "released"; recorded honestly.
- Backend commits local only: per D-17; REL-04 requires appending only.

## Anti-Patterns

None found in phase-modified product files; the work tree is clean.

## Warnings (non-blocking)

- VoiceOver / pt-PT voice behaviour on a real device is unverified; 43-HUMAN-UAT items 1-2 and A11Y-05 remain open for a future accessibility pass.
- Smallest-size check is simulator-only, not TestFlight hardware.
- Live timestamp discrepancy (email approx 21:2x WET vs lookup 20:29Z) is recorded, not reconciled.
- Phased rollout state is unconfirmed.

## Human Verification Required

None blocking the phase.

---

_Verified: 2026-11-12_
_Verifier: Claude (gsd-verifier)_
