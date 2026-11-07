# Phase 40: Sentences Data Plumbing & Contract - Discussion Log

> **Audit trail only.** Do not use as input to planning, research, or execution agents.
> Decisions are captured in CONTEXT.md. This log preserves the alternatives considered.

**Date:** 2026-11-07
**Phase:** 40-sentences-data-plumbing-contract
**Areas discussed:** Fixture swap, Live parity check, SENT-03 split, Offline sentences (plus sparse fixtures, doc fix)

Pre-discussion: the user supplied locked guidance after the backend sync (cmp against the backend fixture at `7a97fe1`+, semantic live parity, cite the backend payload numbers, keep sparse tests via trimmed copies).

---

## Fixture swap

| Option | Description | Selected |
|--------|-------------|----------|
| Keep both | v0.4 frozen as a no-sentences regression; v1.2 added as the current contract | ✓ |
| Replace v0.4 | Single fixture; loses the real "no sentences key" case | |

| Option | Description | Selected |
|--------|-------------|----------|
| Test header + CONTEXT | Comment with commit, sha256 and size; Jest asserts the sha256 | ✓ |
| Fixtures README | `__tests__/fixtures/README.md` listing provenance | |

## Live parity check

| Option | Description | Selected |
|--------|-------------|----------|
| Extend preflight | Deep-equal in `scripts/preflight.ts`; reusable in Phase 44 | ✓ |
| One-off in VERIFICATION | Run once, no tooling | |
| Both | Preflight plus a recorded run | |

## SENT-03 split

| Option | Description | Selected |
|--------|-------------|----------|
| Snapshot here, embed in 41 | Store snapshot and reset in 40; per-question embedding moves to 41 | ✓ |
| All of SENT-03 in 40 | Add an optional sentence field to Question now | |

## Offline sentences

| Option | Description | Selected |
|--------|-------------|----------|
| Keep out of scope | Kickoff decision stands; offline is standard-only | ✓ |
| Reopen for v1.2 | Bundle from the fixture; scope change | |

## Sparse fixtures

| Option | Description | Selected |
|--------|-------------|----------|
| Derive in tests | Deep-clone the v1.2 fixture and trim or corrupt it in helpers | ✓ |
| Checked-in JSON files | Trimmed copies under `__tests__/fixtures/` | |

## Doc fix

| Option | Description | Selected |
|--------|-------------|----------|
| Yes, commit with CONTEXT | Reword ROADMAP Phase 40 and SENT-03/04/05 | ✓ |
| CONTEXT only | Leave ROADMAP/REQUIREMENTS stale | |

## Claude's Discretion

- `Sentences` type naming and shape on `ResolvedVerbs` and the store
- How much of `lookup.ts` lands in Phase 40 versus Phase 41
- Preflight parity output and exit-code behavior

## Deferred Ideas

- Bundled offline sentences; client ETag revalidation; `/events` per-type scores; Phase 44 "Depends on" rewording
