---
phase: 43
slug: fill-in-the-blank-ui
status: draft
nyquist_compliant: true
wave_0_complete: true
created: 2026-11-09
---

# Phase 43 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | Jest via `jest-expo` ~57.0.2 (plain function tests, no testing-library) |
| **Config file** | `package.json` `"jest": { "preset": "jest-expo" }` |
| **Quick run command** | `npx jest __tests__/quiz-blankLabels.test.ts __tests__/feedback-payload.test.ts && npm run typecheck` |
| **Full suite command** | `npm test && npm run typecheck && npm run lint` |
| **Estimated runtime** | ~30 seconds |

---

## Sampling Rate

- **After every task commit:** Run the quick run command
- **After every plan wave:** Run the full suite command
- **Before `/gsd:verify-work`:** The full suite must be green, then complete the manual device checklist
- **Max feedback latency:** 30 seconds

---

## Per-Task Verification Map

Full gate run 2026-11-09 under Node 22.23.2: `npm test` 33 suites / 506 tests passed; `npm run typecheck`, `npm run lint`, `npm run validate-brand` (40/40) all exit 0. Targeted suites (quiz-blankLabels, feedback-payload, quiz-sentenceParts, sentences-lookup): 53 tests passed.

| Task ID | Requirement | Behavior | Test Type | Automated Command | File Exists | Status |
|---------|-------------|----------|-----------|-------------------|-------------|--------|
| 43-01-01 | BLANK-01, A11Y-01 | `buildHintLine` grammar name / empty-translation handling; `BLANK_RUN` is 6 underscores; `buildBlankLabel` contains "blank", no `_`, never the form, edge cases | unit | `npx jest __tests__/quiz-blankLabels.test.ts` | ✅ | ✅ green |
| 43-01-02 | BLANK-03 | Payload from a blank question has exactly 8 keys, no `questionType`, parses with `feedbackPayloadSchema` | unit | `npx jest __tests__/feedback-payload.test.ts` | ✅ | ✅ green |
| 43-02-01 | A11Y-05, BLANK-01 | `BlankSentenceCard` and `accessibilityLanguage` props compile | typecheck + lint + greps | `npm run typecheck && npm run lint` | ✅ | ✅ green |
| 43-02-02 | BLANK-01, BLANK-02 | Question-block layout wiring; answered label equals `composeSentence`, highlighted form is `correctAnswer` | typecheck + lint + greps; unit | `npx jest __tests__/quiz-sentenceParts.test.ts __tests__/sentences-lookup.test.ts` | ✅ | ✅ green |
| 43-03-02 | A11Y-01, A11Y-05, BLANK-03, A11Y-04 | Device VoiceOver, voice switching, Dynamic Type, live report | manual | see Manual-Only Verifications | n/a | ⬜ pending |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

---

## Wave 0 Requirements

- [x] `__tests__/quiz-blankLabels.test.ts`: covers BLANK-01 and A11Y-01
- [x] A key-set test case in `__tests__/feedback-payload.test.ts`: covers BLANK-03
- [x] A `BlankQuestion` fixture, reusing the patterns from the existing quiz-engine mix tests

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| VoiceOver reads the blank as "blank" and never speaks the answer early | A11Y-01 | VoiceOver can't be automated in Jest | On a real iPhone with VoiceOver on, focus the sentence card on an unanswered blank question and listen |
| The sentence uses the pt-PT voice and the translation the en voice | A11Y-05 | Needs the real device's speech engine, with the pt-PT voice installed | Answer, then swipe to the sentence and the translation. If the tag isn't honoured, document it in VERIFICATION (D-14) |
| "blank" is intelligible under the pt-PT voice | A11Y-01 / D-10 | Subjective audio check | Record the outcome. If it's unintelligible, log the D-10 split fallback as a follow-up |
| Wrapping at the largest Dynamic Type on the smallest iPhone, Next reachable, reveal scroll shows the verdict | A11Y-04 regression | Visual | Simulator or device at max text size, on a blank question with a long sentence |
| Report a problem on a blank question submits successfully | BLANK-03 | End-to-end against the live API | Answer a blank question, then Report a problem and submit. Expect the success state |

---

## Validation Sign-Off

- [ ] All tasks have `<automated>` verify or Wave 0 dependencies
- [ ] Sampling continuity: no 3 consecutive tasks without automated verify
- [ ] Wave 0 covers all MISSING references
- [ ] No watch-mode flags
- [ ] Feedback latency < 30s
- [ ] `nyquist_compliant: true` set in frontmatter

**Approval:** pending
