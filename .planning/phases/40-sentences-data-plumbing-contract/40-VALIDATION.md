---
phase: 40
slug: sentences-data-plumbing-contract
status: draft
nyquist_compliant: false
wave_0_complete: false
created: 2026-11-07
---

# Phase 40 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | Jest via `jest-expo` ~57.0.4 |
| **Config file** | `package.json` (`"jest": { "preset": "jest-expo" }`) |
| **Quick run command** | `npx jest __tests__/sentences-schema.test.ts __tests__/dataset-remote.test.ts` |
| **Full suite command** | `npm test && npm run typecheck && npm run lint` |
| **Estimated runtime** | ~30 seconds |

---

## Sampling Rate

- **After every task commit:** Run `npx jest <touched test files>` plus `npm run typecheck`
- **After every plan wave:** Run `npm test && npm run typecheck && npm run lint`
- **Before `/gsd:verify-work`:** Full suite must be green, `cmp` against the backend fixture OK, and (optionally) `npm run preflight` PASS
- **Max feedback latency:** 30 seconds

---

## Per-Task Verification Map

Task IDs are filled in by the planner/executor; requirement-level map below.

| Requirement | Behavior | Test Type | Automated Command | File Exists | Status |
|-------------|----------|-----------|-------------------|-------------|--------|
| SENT-01 | Malformed/partial/missing `sentences` still yields full verbs + learning; bad and non-NFC slots dropped; parser never throws | unit | `npx jest __tests__/sentences-schema.test.ts __tests__/dataset-remote.test.ts` | ❌ W0 (schema test new; remote test extended) | ⬜ pending |
| SENT-01 | End-to-end through `fetchRemoteVerbs` with clones of the v1.2 fixture (key omitted, version 2, corrupted leaves) | contract | `npx jest __tests__/contract-fixture-v1.2.test.ts` | ❌ W0 | ⬜ pending |
| SENT-02 | Sentences present on `resolve()` remote and after `refreshInBackground()`; `undefined` on local fallback | unit | `npx jest __tests__/dataset-source.test.ts` | ✅ extend | ⬜ pending |
| SENT-03 (store half) | `startQuiz` snapshots sentences; mid-quiz refresh does not change them; `reset()` clears; superseded call not committed | unit | `npx jest __tests__/useQuizStore.test.ts` | ✅ extend | ⬜ pending |
| SENT-04 | Fixture sha256/size pin; passes `validateDataset` + `parseSentences`; join rule by verb name; sparse clones | contract | `npx jest __tests__/contract-fixture-v1.2.test.ts` | ❌ W0 | ⬜ pending |
| SENT-04 | Fixture copy byte-equal to backend file | shell | `cmp ../portuguese-verb-backend/contracts/content-verbs-v1.2.sample.json __tests__/fixtures/content-verbs-v1.2.sample.json` | n/a | ⬜ pending |
| SENT-04 | Live semantic parity (parse + deep-equal) | script (network) | `npm run preflight` | ✅ extend `scripts/preflight.ts` | ⬜ pending |
| SENT-05 | Payload size / fetch time vs 15 s timeout recorded | doc | `grep -nE "260,654|39,195|p95" .planning/phases/40-sentences-data-plumbing-contract/40-VERIFICATION.md` | ❌ written at verify | ⬜ pending |
| D-02 | v0.4 regression: parses with `sentences === undefined` | unit | `npx jest __tests__/contract-fixture.test.ts` | ✅ | ⬜ pending |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

---

## Wave 0 Requirements

- [ ] `__tests__/sentences-schema.test.ts` — SENT-01 parser cases (NFC stub, `__proto__` key, non-object inputs, version ≠ 1)
- [ ] `__tests__/contract-fixture-v1.2.test.ts` — SENT-04 (sha256/size pin, sparse clones built in-test)
- [ ] `__tests__/fixtures/content-verbs-v1.2.sample.json` — copied from backend `7a97fe1`+
- [ ] Extensions to `__tests__/dataset-remote.test.ts`, `__tests__/dataset-source.test.ts`, `__tests__/useQuizStore.test.ts`

No framework install needed.

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| Live parity + size/time re-check | SENT-04, SENT-05 | Needs network; Jest stays offline (D-06) | Run `npm run preflight`; record result and timing in VERIFICATION |
| `String.prototype.normalize` on Hermes | SENT-01 | Not confirmable in Jest (Node) | Optional; defer real-device check to Phase 44 |

---

## Validation Sign-Off

- [ ] All tasks have `<automated>` verify or Wave 0 dependencies
- [ ] Sampling continuity: no 3 consecutive tasks without automated verify
- [ ] Wave 0 covers all MISSING references
- [ ] No watch-mode flags
- [ ] Feedback latency < 30s
- [ ] `nyquist_compliant: true` set in frontmatter

**Approval:** pending
