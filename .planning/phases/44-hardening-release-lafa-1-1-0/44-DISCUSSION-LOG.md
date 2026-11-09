# Phase 44: Hardening & Release (Lafa 1.1.0) - Discussion Log

> **Audit trail only.** Do not use as input to planning, research, or execution agents.
> Decisions are captured in CONTEXT.md — this log preserves the alternatives considered.

**Date:** 2026-11-09
**Phase:** 44-hardening-release-lafa-1-1-0
**Areas discussed:** Store listing & screenshots, Device test matrix, Build & version flow, Release options & hand-off

---

## Store listing & screenshots

| Option | Description | Selected |
|--------|-------------|----------|
| Update description | Rewrite "How it works" for blanks + sentences; rest unchanged | ✓ |
| Description + keywords | Also add keywords (100-char cap) | |
| Leave listing unchanged | What's New only | |

| Option | Description | Selected |
|--------|-------------|----------|
| Retake quiz shot + add blank | New 02 (example panel) + new 04 (blank); keep 01, 03 | ✓ |
| Retake only 02 | | |
| Keep all as-is | | |

| Option | Description | Selected |
|--------|-------------|----------|
| Benefit-framed What's New | 1.0.1 style, in whats-new.txt | ✓ |
| You decide | | |

| Option | Description | Selected |
|--------|-------------|----------|
| Device line + short v1.2 paragraph | Mention blanks, sentences, offline fallback | ✓ |
| Device line only | Same as 1.0.1 D-03 | |

| Option | Description | Selected |
|--------|-------------|----------|
| Unanswered blank screenshot | Shows the new question type | ✓ |
| Answered blank | | |
| You decide | | |

## Device test matrix

| Option | Description | Selected |
|--------|-------------|----------|
| Only iPhone 14 Pro | Full REL-02 on device; smallest size via Simulator | ✓ |
| 14 Pro + a small iPhone | | |

| Option | Description | Selected |
|--------|-------------|----------|
| Airplane mode before cold launch | Mirrors Phase 37 E2E-04 | ✓ |
| Airplane + mid-session check | | |

| Option | Description | Selected |
|--------|-------------|----------|
| Smallest for Dynamic Type, 14 Pro for VoiceOver | | ✓ |
| Everything on 14 Pro | | |

| Option | Description | Selected |
|--------|-------------|----------|
| Document, don't block (a11y limitation) | Per Phase 43 D-14 | ✓ |
| Block if "blank" unintelligible | | |

| Option | Description | Selected |
|--------|-------------|----------|
| 44-EVIDENCE.md checklist | Mirrors 37-EVIDENCE.md | ✓ |
| VERIFICATION.md only | | |

## Build & version flow

| Option | Description | Selected |
|--------|-------------|----------|
| app.json → 1.1.0 only | | |
| Both → 1.1.0 | Also package.json (removes drift) | ✓ |

| Option | Description | Selected |
|--------|-------------|----------|
| Straight to EAS production → TestFlight | Same as 1.0.1 | ✓ |
| Preview build first | | |

| Option | Description | Selected |
|--------|-------------|----------|
| Gap-closure plan + rebuild, rerun affected checks + smoke | | ✓ |
| Rerun full REL-02 on new build | | |

## Release options & hand-off

| Option | Description | Selected |
|--------|-------------|----------|
| Phased release ON, auto | 7-day rollout as safety net | ✓ |
| Auto release, phased OFF | Same as 1.0.1 | |
| Manual release | | |

| Option | Description | Selected |
|--------|-------------|----------|
| Status lines under 2026-11-07 entry | Matches Phase 38 D-12 | ✓ |
| New dated mobile section | | |

| Option | Description | Selected |
|--------|-------------|----------|
| Two lines, re-check payload | TestFlight-verified + Ready for Distribution | ✓ |
| One line at release, cite Phase 40 | | |

| Option | Description | Selected |
|--------|-------------|----------|
| Close at Ready for Distribution | | ✓ |
| After 7-day rollout | | |

| Option | Description | Selected |
|--------|-------------|----------|
| Commit locally, don't push | Same as Phase 38 | ✓ |
| Commit and push | | |

## Claude's Discretion

- Wording of description, What's New, review notes, hand-off lines (user approves What's New at submit checkpoint)
- Plan split and checkpoint structure; blank screenshot filename; screenshot capture build

## Deferred Ideas

- D-10 split-label VoiceOver fallback (only if "blank" unintelligible)
- Phase 43 WR-02 modal-props helper hardening
- Physical small-iPhone testing
