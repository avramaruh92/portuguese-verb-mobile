---
status: complete
phase: 43-fill-in-the-blank-ui
source: [43-VERIFICATION.md]
started: 2026-11-09T02:12:00Z
updated: 2026-11-10T23:40:00Z
---

## Current Test

[complete — items 1-2 deferred (REL-02e), item 3 closed by rerun]

## Tests

### 1. VoiceOver reads the unanswered blank card
expected: On a real iPhone with VoiceOver, the unanswered blank card reads the word "blank" (e.g. "Eu, blank, português"), never "underscore" and never the correct answer (A11Y-01, D-10, D-11)
result: deferred — not tested (44-EVIDENCE.md, REL-02e); developer deferred VoiceOver

### 2. pt-PT / en voice switching and blank intelligibility
expected: After answering, the completed sentence (pt-PT voice) and translation (en voice) are separate elements on BlankSentenceCard and on the standard ExamplePanel. Record whether the voice actually switches (if ignored by RN 0.86, record the D-14 limitation; A11Y-05 allows it) and whether "blank" is intelligible under the pt-PT voice (D-10)
result: deferred — not tested (44-EVIDENCE.md, REL-02e); developer deferred VoiceOver

### 3. Dynamic Type at largest size on smallest iPhone
expected: With a long sentence, the blank sentence wraps without clipping, Next stays reachable, and after answering the reveal scroll still brings the verdict into view (also covers review WR-01: card growth after reveal)
result: pass (44-EVIDENCE.md, REL-02f rerun after gap closure)

### 4. Live Report a problem from a blank question
expected: On an answered blank question, Report a problem → any reason → submit reaches the success state (live POST /feedback, 201) (BLANK-03)
result: pass (44-EVIDENCE.md, REL-02b)

## Summary

total: 4
passed: 2
issues: 0
pending: 0
skipped: 2
blocked: 0

## Gaps

- truth: "With a long sentence at largest Dynamic Type on the smallest iPhone, the blank sentence wraps without clipping, Next stays reachable, and the reveal scroll brings the verdict into view"
  status: resolved
  resolution: Setup and Results wrapped in ScrollView (44-10); rerun PASS on build 10 commit (44-12)
  reason: "Developer reported on Lafa SE3 (iOS 26.5, Release, accessibility-extra-extra-extra-large): Setup does not scroll, so Start Quiz, Verb mode and 'Help us improve' are unreachable and no quiz can be started. Root cause: app/index.tsx uses a fixed flex:1 View with no ScrollView; app/results.tsx has the same pattern (not yet observed). Pre-existing, not a 1.1.0 regression."
  severity: major
  test: 3
  artifacts: [44-EVIDENCE.md REL-02f]
  missing: ["ScrollView on Setup and Results", "rerun of quiz steps 2-6 at largest Dynamic Type after the fix"]
