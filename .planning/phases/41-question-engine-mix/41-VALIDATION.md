---
phase: 41
slug: question-engine-mix
status: approved
nyquist_compliant: true
wave_0_complete: false
created: 2026-11-08
---

# Phase 41 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | Jest via `jest-expo` ~57 (plain unit tests in `__tests__/`) |
| **Config file** | `package.json` `"jest": { "preset": "jest-expo" }` |
| **Quick run command** | `npx jest __tests__/quiz-engine.test.ts __tests__/quiz-engine-golden.test.ts __tests__/quiz-engine-mix.test.ts __tests__/quiz-scoring.test.ts __tests__/quiz-share.test.ts __tests__/useQuizStore.test.ts __tests__/useQuizStore-snapshot.test.ts` |
| **Full suite command** | `npm test && npm run typecheck && npm run lint` |
| **Estimated runtime** | ~30 seconds |

---

## Sampling Rate

- **After every task commit:** Run the quick run command
- **After every plan wave:** Run the full suite command
- **Before `/gsd:verify-work`:** Full suite must be green
- **Max feedback latency:** 30 seconds

---

## Per-Task Verification Map

Task → requirement map: 41-01-01 capture (QMIX-03), 41-01-02 golden (QMIX-03), 41-02-01 union + parity (QMIX-03/06, SENT-03), 41-02-02 eligibility helpers (QMIX-04), 41-03-01 mix selection (QMIX-01/02/04/05), 41-03-02 zero-eligible golden (QMIX-03), 41-04-01 store embedding (SENT-03). Requirement → test map:

| Requirement | Behavior | Test Type | Automated Command | File Exists | Status |
|-------------|----------|-----------|-------------------|-------------|--------|
| QMIX-01 | 10 questions; exactly 5 blanks when ≥5 eligible; order shuffled | unit/property | `npx jest __tests__/quiz-engine-mix.test.ts` | ❌ W0 | ⬜ pending |
| QMIX-02 | tenses/verbMode respected; no duplicate triple; pool < 10 throws | property | `npx jest __tests__/quiz-engine-mix.test.ts` | ❌ W0 | ⬜ pending |
| QMIX-03 | Golden: undefined sentences and zero-eligible match frozen legacy output + RNG count; 2 eligible → 2 blanks + 8 standard, no error | golden/unit | `npx jest __tests__/quiz-engine-golden.test.ts` | ❌ W0 | ⬜ pending |
| QMIX-04 | blank: 4 distinct same-verb choices, exactly one correct; formIndex guard; leak cases; tied-form eligible; shortage → ineligible | unit | `npx jest __tests__/quiz-engine-mix.test.ts -t blank` | ❌ W0 | ⬜ pending |
| QMIX-05 | ≥5 eligible verbs → 5 distinct blank verbs; fewer → relaxed fill | unit | `npx jest __tests__/quiz-engine-mix.test.ts` | ❌ W0 | ⬜ pending |
| QMIX-06 | mixed session `score()` / `buildShareMessage()` identical to all-standard | unit | `npx jest __tests__/quiz-scoring.test.ts __tests__/quiz-share.test.ts` | ✅ (extend) | ⬜ pending |
| SENT-03 | every question has `sentence` key; `startQuiz` passes snapshot sentences; mid-quiz refresh does not alter questions | unit/integration | `npx jest __tests__/useQuizStore.test.ts __tests__/useQuizStore-snapshot.test.ts` | ✅ (extend) | ⬜ pending |
| compile | `app/quiz.tsx`, `app/results.tsx`, test literals typecheck against the union | static | `npm run typecheck` | ✅ | ⬜ pending |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

---

## Wave 0 Requirements

- [ ] Frozen legacy output captured from HEAD (before any engine edit) into `__tests__/fixtures/` + `__tests__/quiz-engine-golden.test.ts`
- [ ] `__tests__/quiz-engine-mix.test.ts` — seeded RNG helper, fixture loaders, clone/trim helpers
- [ ] `buildSession` literal in `__tests__/quiz-scoring.test.ts` updated for the new `Question` shape

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| — | — | — | None: plans use an explicit letter class, so no Hermes-only regex risk remains |

---

## Validation Sign-Off

- [x] All tasks have `<automated>` verify or Wave 0 dependencies
- [x] Sampling continuity: no 3 consecutive tasks without automated verify
- [x] Wave 0 covers all MISSING references
- [x] No watch-mode flags
- [x] Feedback latency < 30s
- [x] `nyquist_compliant: true` set in frontmatter

**Approval:** approved 2026-11-08
