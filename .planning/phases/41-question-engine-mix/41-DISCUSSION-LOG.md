# Phase 41: Question Engine & Mix - Discussion Log

> **Audit trail only.** Do not use as input to planning, research, or execution agents.
> Decisions are captured in CONTEXT.md — this log preserves the alternatives considered.

**Date:** 2026-11-08
**Phase:** 41-question-engine-mix
**Areas discussed:** Few or zero eligible slots, Sentences on standard Qs, Leak check & tied forms, Store snapshot field

---

## Few or zero eligible slots

| Option | Description | Selected |
|--------|-------------|----------|
| Use the legacy path | Today's sampleTriples/buildQuestion, same RNG, then attach sentences | ✓ |
| Mix path with 0 blanks | New selection code with blankCount = 0 | |

| Option | Description | Selected |
|--------|-------------|----------|
| Plain shuffle | Shuffle all 10; blanks may be back-to-back | ✓ |
| Spread constraint | Cap runs of blanks | |
| Alternate | Deterministic S B S B | |

| Option | Description | Selected |
|--------|-------------|----------|
| Always 5 | min(5, eligible) | ✓ |
| Random 3–5 | Vary per quiz | |

**User's choice:** All recommended options.

---

## Sentences on standard Qs

| Option | Description | Selected |
|--------|-------------|----------|
| Embed any parsed slot | Standard Qs show sentence after answering; no leak risk | ✓ |
| Only blank-eligible slots | One eligibility rule for both types | |

| Option | Description | Selected |
|--------|-------------|----------|
| No constraint | Standard Qs sample as today | ✓ |
| Prefer distinct verbs | Standard Qs avoid blank verbs | |

| Option | Description | Selected |
|--------|-------------|----------|
| Distinct first, then fill | One blank per verb, then fill from any verb to reach target | ✓ |
| Cap at 2 per verb | May yield fewer than 5 blanks | |

**User's choice:** All recommended options.

---

## Leak check & tied forms

| Option | Description | Selected |
|--------|-------------|----------|
| Case-insensitive, accent-exact | Unicode-letter tokens, lowercased compare | ✓ |
| Exact match only | Case- and accent-exact | |
| Accent-folded too | Strip diacritics (over-rejects) | |

| Option | Description | Selected |
|--------|-------------|----------|
| Eligible | Tied-form slots (506/1,200) allowed as blanks | ✓ |
| Exclude | Only unique-form slots | |

| Option | Description | Selected |
|--------|-------------|----------|
| Skip guard, rely on dedupe | No formIndex → string distinctness suffices | ✓ |
| Slot ineligible | Require formIndex for blanks | |

**User's choice:** All recommended options.
**Notes:** Fixture analysis shown first: 0 leaks, 0 hyphen-adjacent, 0 sentence-initial, 506 tied slots.

---

## Store snapshot field

| Option | Description | Selected |
|--------|-------------|----------|
| Keep, pass into generate | Store field stays; quiz reads only question.sentence | ✓ |
| Remove the field | Single source; rewrites Phase 40 tests | |

| Option | Description | Selected |
|--------|-------------|----------|
| Required `sentence: SentenceSlot \| undefined` | Matches learning precedent | ✓ |
| Optional `sentence?` | Omit key when absent | |

**User's choice:** All recommended options.

---

## Claude's Discretion

- generate() signature for sentences; helper split; composeBlanked timing; minimal quiz.tsx type adjustments.

## Deferred Ideas

None.
