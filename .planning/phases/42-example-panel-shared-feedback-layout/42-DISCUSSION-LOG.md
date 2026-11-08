# Phase 42: Example Panel & Shared Feedback Layout - Discussion Log

> **Audit trail only.** Do not use as input to planning, research, or execution agents.
> Decisions are captured in CONTEXT.md — this log preserves the alternatives considered.

**Date:** 2026-11-08
**Phase:** 42-example-panel-shared-feedback-layout
**Areas discussed:** Footer before answering, Verdict wording & placement, Example panel look, Reveal & scroll behaviour

---

## Footer before answering

| Option | Description | Selected |
|--------|-------------|----------|
| Disabled Next | Footer always there; Next greyed and non-interactive until answered; nothing moves | ✓ |
| Hidden, space reserved | Today's opacity-0 approach inside an empty footer bar | |
| Footer appears on answer | No footer until answered; scroll area resizes at reveal | |

**User's choice:** Disabled Next

| Option | Description | Selected |
|--------|-------------|----------|
| Stay in scroll content | Two-action row stays at end of scroll content; footer holds only Next | ✓ |
| Move into the footer | Next plus link row, always visible; taller footer | |
| Report in footer, Help in scroll | Splits the v0.4 pair | |

**User's choice:** Stay in scroll content

| Option | Description | Selected |
|--------|-------------|----------|
| Keep today's rule | v0.4 divergent gating (PFDBK-02) unchanged | ✓ |
| Change it | — | |

**User's choice:** Keep today's rule

| Option | Description | Selected |
|--------|-------------|----------|
| Same button, full width | Primary 44pt, full width, background footer with thin top divider | ✓ |
| Same button, no divider | Seamless with screen | |
| You decide | UI design contract picks | |

**User's choice:** Same button, full width

---

## Verdict wording & placement

| Option | Description | Selected |
|--------|-------------|----------|
| Directly under the choices | Choices → verdict → panel → explanation; choices don't move | ✓ |
| Above the choices | Pushes choices down on tap | |

| Option | Description | Selected |
|--------|-------------|----------|
| Two lines | "Incorrect" heading + "The answer is **falo**" | ✓ |
| One line | "Incorrect — the answer is falo" | |
| Two lines, no "The answer is" | "Incorrect" + "**falo**" | |

| Option | Description | Selected |
|--------|-------------|----------|
| Just "Correct!" | Form not repeated; panel highlights it | ✓ |
| "Correct!" + the form | Mirrors wrong case | |

| Option | Description | Selected |
|--------|-------------|----------|
| No icon, text only | Text + colour already satisfy EXMP-04 | ✓ |
| Add a ✓ / ✕ glyph | Hidden from VoiceOver | |

| Option | Description | Selected |
|--------|-------------|----------|
| Show verdict anyway (no-sentence questions) | Verdict is part of the shared layout; only the panel is omitted | ✓ |
| No verdict without a sentence | Strictly today's layout | |

**Notes:** EXMP-07 "matches today's layout" interpreted as applying to the example-panel slot.

---

## Example panel look

| Option | Description | Selected |
|--------|-------------|----------|
| Card in infoSoft blue | Distinct from grey ExplanationPanel | ✓ |
| Grey surface card | Same as ExplanationPanel | |
| No card, plain text block | Lightest | |

| Option | Description | Selected |
|--------|-------------|----------|
| "Example" caption | Short caption-sized label | ✓ |
| No label | — | |
| "In a sentence" | Friendlier, longer | |

| Option | Description | Selected |
|--------|-------------|----------|
| Secondary colour, regular | textSecondary, body size | ✓ |
| Secondary colour, italic | Gloss cue | |
| Caption size, secondary | Smaller | |

---

## Reveal & scroll behaviour

| Option | Description | Selected |
|--------|-------------|----------|
| Show verdict, keep choices partly visible | Scroll just enough; none if it fits | ✓ |
| Bottom of the revealed content | Always scroll to end of last panel | |
| Verdict pinned to top | Always hides choices | |

| Option | Description | Selected |
|--------|-------------|----------|
| Animated, respects Reduce Motion | Smooth; instant when Reduce Motion on | ✓ |
| Always instant | — | |

| Option | Description | Selected |
|--------|-------------|----------|
| No entry animation | Appear immediately like ExplanationPanel | ✓ |
| Short fade-in | ~150ms, skipped under Reduce Motion | |

| Option | Description | Selected |
|--------|-------------|----------|
| Verdict + form + sentence | One combined announcement | ✓ |
| Verdict + form only | Sentence read on swipe | |

---

## Claude's Discretion

- Exact spacing, divider token, disabled-Next visual treatment
- Choice accessibility label/hint wording (A11Y-02)
- Fit-in-view measurement approach
- Component split and pure helper placement
- Announcement on a correct answer includes the form ("Correct! falo. …") to satisfy A11Y-03, though the visual verdict omits it

## Deferred Ideas

None
