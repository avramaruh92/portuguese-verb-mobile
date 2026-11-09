---
status: partial
phase: 43-fill-in-the-blank-ui
source: [43-VERIFICATION.md]
started: 2026-11-09T02:12:00Z
updated: 2026-11-09T02:12:00Z
---

## Current Test

[awaiting human testing]

## Tests

### 1. VoiceOver reads the unanswered blank card
expected: On a real iPhone with VoiceOver, the unanswered blank card reads the word "blank" (e.g. "Eu, blank, português"), never "underscore" and never the correct answer (A11Y-01, D-10, D-11)
result: [pending]

### 2. pt-PT / en voice switching and blank intelligibility
expected: After answering, the completed sentence (pt-PT voice) and translation (en voice) are separate elements on BlankSentenceCard and on the standard ExamplePanel. Record whether the voice actually switches (if ignored by RN 0.86, record the D-14 limitation; A11Y-05 allows it) and whether "blank" is intelligible under the pt-PT voice (D-10)
result: [pending]

### 3. Dynamic Type at largest size on smallest iPhone
expected: With a long sentence, the blank sentence wraps without clipping, Next stays reachable, and after answering the reveal scroll still brings the verdict into view (also covers review WR-01: card growth after reveal)
result: [pending]

### 4. Live Report a problem from a blank question
expected: On an answered blank question, Report a problem → any reason → submit reaches the success state (live POST /feedback, 201) (BLANK-03)
result: [pending]

## Summary

total: 4
passed: 0
issues: 0
pending: 4
skipped: 0
blocked: 0

## Gaps
