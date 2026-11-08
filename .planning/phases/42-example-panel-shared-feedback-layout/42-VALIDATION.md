---
phase: 42
slug: example-panel-shared-feedback-layout
status: approved
nyquist_compliant: true
wave_0_complete: true
created: 2026-11-08
---

# Phase 42 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | Jest via `jest-expo` ~57 (plain unit tests in `__tests__/`, no RNTL) |
| **Config file** | `package.json` `"jest": { "preset": "jest-expo" }` |
| **Quick run command** | `npx jest __tests__/quiz-announce.test.ts __tests__/quiz-sentenceParts.test.ts __tests__/quiz-revealScroll.test.ts __tests__/quiz-choice-style.test.ts` |
| **Full suite command** | `npm test && npm run typecheck && npm run lint` |
| **Estimated runtime** | ~30 seconds |

---

## Sampling Rate

- **After every task commit:** Run the quick run command
- **After every plan wave:** Run the full suite command
- **Before `/gsd:verify-work`:** Full suite must be green, plus the manual checklist below
- **Max feedback latency:** 30 seconds

---

## Per-Task Verification Map

Gate observed green (Node v25.0.0 shell): npm test 32 suites / 484 tests passed; typecheck, lint clean; validate-brand 40/40.

| Task ID | Requirement | Behavior | Test Type | Automated Command | File Exists | Status |
|---------|-------------|----------|-----------|-------------------|-------------|--------|
| 42-01-01 | EXMP-02 | `sentenceParts` keeps before/after untrimmed, form == correctAnswer, accents byte-for-byte | unit | `npx jest __tests__/quiz-sentenceParts.test.ts` | ✅ | ✅ green |
| 42-01-02 | EXMP-01 / EXMP-04 / EXMP-07 | Example/verdict components | typecheck + lint | `npm run typecheck && npm run lint` | ✅ | ✅ green |
| 42-02-01 | A11Y-03 / D-18 | Announcement string (wrong / correct / no-sentence / accents, no double punctuation) | unit | `npx jest __tests__/quiz-announce.test.ts` | ✅ | ✅ green |
| 42-02-02 | EXMP-05 | Reveal scroll offset math | unit | `npx jest __tests__/quiz-revealScroll.test.ts` | ✅ | ✅ green |
| 42-03-01 | EXMP-03 / EXMP-05 / EXMP-06 / EXMP-07, A11Y-02 / A11Y-04 | Quiz screen layout, ordering, pinned footer | typecheck + lint + greps | `npm run typecheck && npm run lint` | ✅ | ✅ green |
| 42-03-02 | A11Y-03 dispatch, EXMP-05 scroll | No ref access / scroll / announce during render | lint (React Compiler rules) | `npm run lint` | ✅ | ✅ green |
| 42-04-02 | EXMP-03/05/06/07, A11Y-02/03/04 | VoiceOver, Dynamic Type, Reduce Motion, order, no-gap | manual (device) | - | - | ✅ green |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

---

## Wave 0 Requirements

- [x] `__tests__/quiz-announce.test.ts` — EXMP-01, EXMP-04, A11Y-03
- [x] `__tests__/quiz-sentenceParts.test.ts` — EXMP-02
- [x] `__tests__/quiz-revealScroll.test.ts` — EXMP-05

No framework install needed.

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| Verdict → example → explanation order; translation hidden before answering | EXMP-03, EXMP-06 | No render tests by project convention | Answer a sentence question wrong and right; confirm order and that no translation shows before tapping |
| Sentence-less question shows no panel and no gap | EXMP-07 | Layout behaviour | Answer a standard (no-sentence) question; compare to pre-phase layout |
| Pinned Next footer always reachable; revealed panel scrolls into view | EXMP-05 | Scroll / layout on device | On iPhone SE-size simulator, answer a question low on screen; panel scrolls in, Next stays pinned with safe-area padding |
| Reduce Motion → instant scroll | EXMP-05 | OS setting | Enable Reduce Motion; answer; scroll is not animated |
| VoiceOver: choice role/label/state; result + correct form announced once | A11Y-02, A11Y-03 | Speech output | VoiceOver on; focus choices, tap one; hear the announcement exactly once and not cut off |
| Largest Dynamic Type, no clipping | A11Y-04 | Device text scaling | Settings > Accessibility > Larger Text at max on iPhone SE-size simulator; all content wraps, Next reachable |
| Offline fallback path | EXMP-07 | Network state | Airplane mode at launch; quiz still works, no empty panels |

**Manual results (2026-11-08, user-reported "okay all good"):** all rows passed. Steps 1-5, 7, 8 (before-answer state, verdict/example/explanation order, Next scroll reset and label, no-gap for sentence-less/offline, largest Dynamic Type, Reduce Motion) on the iOS Simulator (iPhone SE 3rd gen). Step 6 (VoiceOver roles/states, single uncut announcement) on a physical iPhone 14 Pro via a local `npx expo run:ios --device` debug build. Step 9 (VoiceOver focus on hidden "Report a problem" before answering; pre-existing, out of scope): not observed.

---

## Validation Sign-Off

- [x] All tasks have `<automated>` verify or Wave 0 dependencies
- [x] Sampling continuity: no 3 consecutive tasks without automated verify
- [x] Wave 0 covers all MISSING references
- [x] No watch-mode flags
- [x] Feedback latency < 30s
- [x] `nyquist_compliant: true` set in frontmatter

**Approval:** approved 2026-11-08
