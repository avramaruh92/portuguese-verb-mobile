# Phase 43: Fill-in-the-Blank UI - Discussion Log

> **Audit trail only.** Do not use as input to planning, research, or execution agents.
> Decisions are captured in CONTEXT.md. This log preserves the alternatives considered.

**Date:** 2026-11-09
**Phase:** 43-fill-in-the-blank-ui
**Areas discussed:** Blank → completed handoff, Blank visual & hint line, VoiceOver & language tags, Report a problem on blanks

---

## Blank → completed handoff

| Option | Description | Selected |
|--------|-------------|----------|
| Question block shows completed, no ExamplePanel | Sentence transforms in place, with no duplicate panel | ✓ |
| Keep blank in place, ExamplePanel below | Identical to standard questions; the blank stays visible | |
| Both: fill in place AND ExamplePanel | The sentence shows twice | |

| Option | Description | Selected |
|--------|-------------|----------|
| Always the correct form | Wrong pick shown on its button and in the verdict | ✓ |
| Wrong pick struck through + correct form | Inline contrast, needs a new style | |

| Option | Description | Selected |
|--------|-------------|----------|
| Stays in question block, above choices | Choices don't move; verdict below the choices | ✓ |
| Moves below verdict as panel | Same position as on standard questions | |

| Option | Description | Selected |
|--------|-------------|----------|
| Heading and hint both stay | No layout jump | ✓ |
| Heading stays, hint hides | The sentence shifts up | |

| Option | Description | Selected |
|--------|-------------|----------|
| Same card before and after | The infoSoft card throughout | ✓ |
| Plain text, no card | | |
| Plain before, card after | Visible jump | |

## Blank visual & hint line

| Option | Description | Selected |
|--------|-------------|----------|
| Fixed underscore run | Inline in nested Text, wraps | ✓ |
| Underlined spaces | Rendering is unpredictable on iOS | |
| Inline pill / box | A View can't wrap inside Text | |

| Option | Description | Selected |
|--------|-------------|----------|
| Constant width | No length hint | ✓ |
| Match correct form length | Leaks the answer's length | |

| Option | Description | Selected |
|--------|-------------|----------|
| Include grammar name, matching standard questions | Consistent tense wording | ✓ |
| Tense label only | Literal to BLANK-01 | |

| Option | Description | Selected |
|--------|-------------|----------|
| Heading → sentence card → hint | | ✓ |
| Heading → hint → sentence card | | |
| Caption heading → sentence → hint | | |

## VoiceOver & language tags

| Option | Description | Selected |
|--------|-------------|----------|
| One pt-PT element, "blank" inside | Simple; verify pronunciation on device | ✓ |
| Split pt-PT/en pieces | Correct pronunciation, but 3 swipe stops | |
| English element until answered | Weakens A11Y-05 | |

| Option | Description | Selected |
|--------|-------------|----------|
| Every PT sentence + translation (blank card + ExamplePanel) | | ✓ |
| Also choices and infinitive | | |
| Blank card only | | |

| Option | Description | Selected |
|--------|-------------|----------|
| Same announcement, unchanged | One code path | ✓ |
| Blank variant without "Example:" | | |

| Option | Description | Selected |
|--------|-------------|----------|
| Keep props, document, don't block | | ✓ |
| Block until workaround | | |

## Report a problem on blanks

| Option | Description | Selected |
|--------|-------------|----------|
| Exactly as standard questions | No contract risk | ✓ |
| Append "[blank]" marker | Smuggles questionType | |
| Append shown sentence | Message length risk | |

| Option | Description | Selected |
|--------|-------------|----------|
| Same 4 reasons | | ✓ |
| Add sentence-specific reason | Scope creep | |

## Claude's Discretion

- Underscore count and colour, the "Example" caption on the blank card, the component and helper split, how `app/quiz.tsx` branches, and how the translation becomes separately focusable.

## Deferred Ideas

- pt-PT tagging of choices, the verb heading and the infinitive.
- A sentence-specific feedback reason.
- Split-language VoiceOver for the blank (fallback only).
