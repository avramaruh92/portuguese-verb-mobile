---
phase: 40-sentences-data-plumbing-contract
verified: 2026-11-08T12:00:00Z
status: passed
score: 5/5 roadmap criteria verified; all prior gaps closed
re_verification:
  previous_status: gaps_found
  previous_score: 4/5 (CR-01 and WR-01 open)
  gaps_closed:
    - "CR-01 prototype-pollution guard (T-40-01)"
    - "WR-01a tautological join-rule test"
    - "WR-01b vacuous mid-quiz snapshot test"
    - "WR-02 stale snapshot after InsufficientVerbsError"
    - "WR-03 misleading preflight parity label and advice"
  gaps_remaining: []
  regressions: []
advisory:
  - "Review WR-01 (Phase 40 re-review): parseSentences returns null-prototype objects typed as plain Records. Advisory, to be handled in Phase 41 (see below)."
---

# Phase 40: Sentences data plumbing and contract - Re-verification Report

**Phase Goal:** The app receives, validates and snapshots optional example-sentence data from the backend without ever putting the verb dataset or quiz start at risk.
**Status:** passed
**Re-verification:** Yes, after gap closure plans 40-05 and 40-06.

I read the source rather than the SUMMARYs. I re-ran `cmp` against the backend fixture (identical), `tsc --noEmit` (clean) and `jest` (27 suites, 360 tests pass). I found no TBD/FIXME/XXX markers in the touched source.

## Previously failed items

| Item | Status | Evidence |
|---|---|---|
| CR-01 inherited-key pollution | CLOSED | `src/sentences/schema.ts`: `out`, per-verb and per-tense containers are `Object.create(null)`. Input maps are read through `ownValue` (own-property only). `hasOwn` guards before every write. `__proto__`/`constructor`/`prototype` are skipped, and NFD verb keys are dropped. Tests cover 7 inherited names and assert that built-ins stay unmodified. |
| WR-01a join-rule test | CLOSED | `contract-fixture-v1.2.test.ts` asserts literal composed sentences and checks that every raw fixture leaf survived parsing. |
| WR-01b mid-quiz snapshot | CLOSED | The false claim was removed from `useQuizStore.test.ts`. The new `useQuizStore-snapshot.test.ts` drives the real `source.ts` refresh. The store snapshot is set once in `startQuiz`. Review IN-01 notes that a code comment overstates step 3; this is cosmetic. |
| WR-02 stale snapshot | CLOSED | `useQuizStore.ts` InsufficientVerbsError branch resets `verbs`, `learning`, `sentences` and `source`. A regression test was added. |
| WR-03 preflight parity | CLOSED | The label is `/content/verbs fixture parity`, and the failure output names the differing sections and the first differing verb. It no longer advises a blind re-pin. |

## Roadmap success criteria (regression check)

| # | Truth | Status | Evidence |
|---|---|---|---|
| 1 | Malformed, partial or missing `sentences` still yields full verbs and learning; bad slots dropped; quiz starts | VERIFIED | `remote.ts:45` calls `parseSentences` after verbs validation. The parser is try/catch-wrapped, never throws, and drops per slot (Zod leaf plus NFC). |
| 2 | Sentences are carried by both remote sites, `undefined` on local | VERIFIED | `source.ts:25-26` (resolve), `source.ts:59-66` (refreshInBackground), `source.ts:33` (local: `undefined`). |
| 3 | `startQuiz` snapshots sentences; mid-quiz refresh cannot change them; reset clears | VERIFIED | `useQuizStore.ts`: field, `initialState` (reset spreads it), and `startQuiz` set. The snapshot test exercises a real refresh. |
| 4 | v1.2 fixture is `cmp`-identical to the backend (7a97fe1+); commit recorded; semantic parity; sparse tests | VERIFIED | `cmp` re-run: identical. `40-CONTRACT-RECORD.md` holds commit, sha256 and size. Parity is in `scripts/preflight.ts` (recorded live run 5/5 passed; not re-run live). |
| 5 | Payload size and fetch time recorded vs 15s timeout | VERIFIED | `40-CONTRACT-RECORD.md`: about 261 KB identity, about 39 KB br, warm p95 <= 160 ms, `TIMEOUT_MS = 15_000` unchanged. |

## Requirements coverage

| ID | Plans | Status |
|---|---|---|
| SENT-01 | 40-01, 40-03, 40-04, 40-05 | SATISFIED |
| SENT-02 | 40-03 | SATISFIED |
| SENT-03 | 40-03, 40-06 | SATISFIED |
| SENT-04 | 40-02, 40-04, 40-05 | SATISFIED |
| SENT-05 | 40-02 | SATISFIED |

All five IDs are mapped to Phase 40 in REQUIREMENTS.md, and there are no orphans. The REQUIREMENTS.md checkboxes and traceability rows still read Pending/unchecked, so the orchestrator should tick them on phase completion.

## Judgement on review WR-01 (null-prototype objects typed as plain Records)

**Advisory, not a blocker, and it does not affect the phase goal.** Reasons:

- The goal is about receiving, validating and snapshotting without risk to the dataset or quiz start. That holds. The null-prototype choice is the mechanism that makes the T-40-01 mitigation work, and nothing in `app/` or `src/` reads `sentences` yet, so no runtime path can hit the type/runtime mismatch.
- The only sanctioned accessor, `getSentence` in `src/sentences/lookup.ts`, uses `Object.prototype.hasOwnProperty.call` at all three levels, so it is correct on both null-prototype and plain objects.
- The risk is a Phase 41 consumer calling `.hasOwnProperty`, stringifying, or spreading the object directly. That is a Phase 41 design concern.

**Carry into Phase 41:** consume `sentences` only through `getSentence`, or first make the `Sentences` runtime shape explicit. Options are `Map` accumulation materialized with `Object.fromEntries` (plain prototype, still safe) or a doc comment on `Sentences` in `types.ts` plus null-prototype test fixtures. The review's other items (IN-01..IN-04) are cosmetic.

## Anti-patterns

None blocking. The remaining items are the review's info-level items: sample slots without join spacing, the `checkSentencesParity` name, and an undocumented hand-written envelope type.

## Human verification

None required. There is no UI in this phase, and on-device parse timing is deferred to Phase 44.

---

_Verified: 2026-11-08_
_Verifier: Claude (gsd-verifier)_
