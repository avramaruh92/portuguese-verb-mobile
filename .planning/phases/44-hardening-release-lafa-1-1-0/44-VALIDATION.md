---
phase: 44
slug: hardening-release-lafa-1-1-0
status: planned
nyquist_compliant: true
wave_0_complete: false
created: 2026-11-09
---

# Phase 44 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | Jest 29 via `jest-expo` ~57 (plain unit tests in `__tests__/`, no RNTL) |
| **Config file** | `package.json` `"jest": { "preset": "jest-expo" }` |
| **Quick run command** | `npm test` |
| **Full suite command** | `npm test && npm run typecheck && npm run lint && npm run validate-brand` (Node 22.23.2 on PATH) |
| **Estimated runtime** | ~30 seconds (tests ~4 s) |

---

## Sampling Rate

- **After every task commit:** Run `npm test`
- **After every plan wave:** Run the full suite command, plus `npm run preflight` once before `eas build`
- **Before `/gsd:verify-work`:** Full suite green, `44-EVIDENCE.md` rows complete, `store/submission-log.md` v1.1.0 section complete
- **Max feedback latency:** 30 seconds (automated gates); device checks are human checkpoints

---

## Per-Task Verification Map

Requirement-level map (plans: REL-01 → 44-01, 44-03; REL-02 → 44-03, 44-04, 44-05; REL-03 → 44-02, 44-03, 44-06..44-09; REL-04 → 44-06, 44-09):

| Requirement | Behavior | Test Type | Automated Command | File Exists | Status |
|-------------|----------|-----------|-------------------|-------------|--------|
| REL-01 | four gates pass | automated | full suite command | ✅ | ⬜ pending |
| REL-01 | live sentences present/parity + payload size/timing | automated (network) | `npm run preflight` | ✅ | ⬜ pending |
| REL-01 | version is 1.1.0 in app.json, package.json, package-lock.json; slug/buildNumber unchanged | automated | `node -e` check of the version fields; `git diff -- app.json` shows only `version` | ✅ | ⬜ pending |
| REL-02 | engine coverage of 5+5 mix and blank fallbacks | automated | `npm test` | ✅ | ⬜ pending |
| REL-02 | device/simulator checks (online mix + panel, offline fallback, 201 blank feedback, Results/share, VoiceOver, largest Dynamic Type) | manual | human-verify checkpoints → rows in `44-EVIDENCE.md` | ❌ W0 | ⬜ pending |
| REL-03 | build FINISHED, build id/number recorded | semi-automated | `eas build:list --platform ios --limit 1 --json` | n/a | ⬜ pending |
| REL-03 | What's New ≤ 4000 chars and matches log | automated | `wc -m store/metadata/whats-new.txt`; grep log | ✅ | ⬜ pending |
| REL-03 | screenshots 1320x2868, no alpha | automated | `sips -g pixelWidth -g pixelHeight -g hasAlpha store/screenshots/*.png` | ✅ | ⬜ pending |
| REL-03 | public lookup shows 1.1.0 (US + pt) | automated (network) | `curl -s "https://itunes.apple.com/lookup?bundleId=com.avram.aruh.lafa"` and `&country=pt` | n/a | ⬜ pending |
| REL-04 | hand-off status lines present, `last_updated` bumped, single-file local commit, not pushed | automated | `grep -c "(mobile):" ../portuguese-verb-backend/docs/mobile-handoff.md`; `git -C ../portuguese-verb-backend log -1 --stat`; `git -C ../portuguese-verb-backend status -sb` | ✅ | ⬜ pending |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

---

## Wave 0 Requirements

- [ ] `.planning/phases/44-hardening-release-lafa-1-1-0/44-EVIDENCE.md` skeleton modeled on `37-EVIDENCE.md` (pre-build gates, EAS build, TestFlight install, per-check rows, simulator coverage, 43-HUMAN-UAT 1-4 closure map)
- [ ] iPhone SE (3rd generation) simulator created (`xcrun simctl create`)

No framework install needed.

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| Online 5+5 mix with example panel on both question types | REL-02 | No device automation; RNTL excluded by project rule | TestFlight build on iPhone 14 Pro, live content |
| Offline standard-only fallback | REL-02 | Requires airplane mode + cold launch | Force-quit, airplane mode on, cold launch (D-06) |
| 201 feedback from a blank question | REL-02 | Live backend + device | Report a problem on a blank question; success state shown |
| Results and share unchanged | REL-02 | Visual/native share sheet | Complete quiz, share |
| VoiceOver (blank read, no leak, pt-PT/en switching, post-answer announcement) | REL-02 / A11Y-01 / A11Y-05 | Screen reader behavior | iPhone 14 Pro; document-don't-block per D-08 |
| Largest Dynamic Type on smallest size | REL-02 | Layout on SE-size screen | SE 3rd gen simulator, Release build, `content_size accessibility-extra-extra-extra-large` |
| ASC entry, submit, review status transitions | REL-03 | Apple web UI | Human-action checkpoints; record strings verbatim |

---

## Validation Sign-Off

- [ ] All tasks have `<automated>` verify or Wave 0 dependencies
- [ ] Sampling continuity: no 3 consecutive tasks without automated verify
- [ ] Wave 0 covers all MISSING references
- [ ] No watch-mode flags
- [ ] Feedback latency < 30s
- [ ] `nyquist_compliant: true` set in frontmatter

**Approval:** plan-checker passed 2026-11-09 (Wave 0 items scheduled in plan 44-01 Task 1)
