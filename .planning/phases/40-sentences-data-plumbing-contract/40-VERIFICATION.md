---
phase: 40-sentences-data-plumbing-contract
verified: 2026-11-08T00:00:00Z
status: gaps_found
score: 4/5 roadmap criteria fully verified (SC1 verified with an open T-40-01 hardening gap; SC3 verified in code, test evidence weak)
gaps:
  - truth: "T-40-01 prototype-pollution guard: parseSentences cannot mutate shared built-ins from network input (plan 40-01 threat mitigation; SENT-01 'never fails / never harms')"
    status: failed
    reason: "CR-01 in 40-REVIEW.md, confirmed by reading src/sentences/schema.ts. `out` is a plain `{}` and UNSAFE_KEYS blocks only __proto__/constructor/prototype. A verb key such as `toString`/`valueOf`/`hasOwnProperty` makes `out[verb] ??= {}` resolve to the inherited function, so tense and slot data are written onto a process-wide built-in, and the verb's data is lost. Reviewer reproduced it with a probe. The only existing test covers __proto__."
    artifacts:
      - path: "src/sentences/schema.ts"
        issue: "line 35 UNSAFE_KEYS incomplete; line 42 `const out = {}` inherits from Object.prototype; line 54 `??=` writes through inherited keys"
      - path: "__tests__/sentences-schema.test.ts"
        issue: "no test for inherited keys other than __proto__"
    missing:
      - "Build `out` with Object.create(null) (or a Map) and use own-property checks before ??="
      - "Add it.each(['toString','hasOwnProperty','valueOf']) tests asserting built-ins stay unmodified"
  - truth: "Tests prove the join rule and mid-quiz snapshot (WR-01)"
    status: partial
    reason: "contract-fixture-v1.2.test.ts join-rule assertion reimplements composeSentence and cannot fail; useQuizStore 'ignores a mid-quiz re-point' test cannot fail because selectAnswer/advance never call resolveVerbs. Implementation is present and correct by reading, but the SENT-03 'cannot change mid-quiz' claim and the SENT-04 join-rule claim are not actually guarded by a test that can fail."
    artifacts:
      - path: "__tests__/contract-fixture-v1.2.test.ts"
        issue: "tautological join-rule assertion (~L116-118)"
      - path: "__tests__/useQuizStore.test.ts"
        issue: "vacuous mid-quiz snapshot test (~L300-312)"
    missing:
      - "Assert a literal expected sentence and that slot.before/after do not contain the conjugated form"
      - "Make the snapshot test exercise a real refresh landing mid-quiz, or drop the claim"
re_verification: false
---

# Phase 40: Sentences data plumbing and contract - Verification Report

**Phase Goal:** The app receives, validates and snapshots optional example-sentence data from the backend without ever putting the verb dataset or quiz start at risk.
**Status:** gaps_found (one real defect in a claimed security mitigation, plus tests that cannot fail)
**Re-verification:** No, initial verification.

I did not rely on the SUMMARY files. I read the source, and re-ran `cmp`, sha256, `tsc --noEmit` (clean) and `jest` (26 suites, 342 tests pass).

## Observable Truths (ROADMAP success criteria)

| # | Truth | Status | Evidence |
|---|-------|--------|----------|
| 1 | Malformed, partial or missing `sentences` still yields full verbs and `learning`; bad slots dropped; quiz starts | VERIFIED, with CR-01 caveat | `remote.ts:45` calls `parseSentences(payload.sentences)` after `validateDataset` and `learning`. The parser is wrapped in try/catch and drops per slot (Zod leaf + NFC check). The `toString`-style key problem (CR-01) does not break the dataset or quiz start, because the parser still returns, but it does corrupt a global built-in. See Gaps. |
| 2 | Sentences present on remote path (incl. background refresh), absent on local fallback | VERIFIED | `source.ts:25-26` (resolve), `source.ts:59-66` (refreshInBackground carries `sentences`), `source.ts:33` (`sentences: undefined` on local). |
| 3 | `startQuiz` snapshots sentences; mid-quiz refresh cannot change them; reset clears | VERIFIED in code, test evidence weak | `useQuizStore.ts:29,50,65,78`: destructured from `resolveVerbs()` and set once in `startQuiz`; initial state is `undefined`, and reset spreads `initialState`. The mid-quiz test is vacuous (WR-01). WR-02: the `InsufficientVerbsError` branch leaves the previous session's snapshot (including `sentences`) in the store. Phase 41 will read it. Warning, not a criterion failure. |
| 4 | v1.2 fixture `cmp`-identical to backend at `7a97fe1`+, commit recorded; semantic live parity; sparse contract tests | VERIFIED | `cmp` returns identical (re-run now). sha256 and size match the record. `git merge-base --is-ancestor 7a97fe1 HEAD` in the backend repo is true. v0.4 fixture and `contract-fixture.test.ts` have no diff vs `567de3b`. Parity lives in `scripts/preflight.ts`; the recorded live run passed. Sparse cases are built from in-test clones. The join-rule test is tautological (WR-01), though the other contract assertions (pin, validators, full fetch path, clones) are real. |
| 5 | Payload size and fetch time vs 15s timeout recorded citing backend measurement | VERIFIED | Recorded below. `TIMEOUT_MS = 15_000` unchanged in `remote.ts:10`; no `If-None-Match`/ETag in `remote.ts`. |

**Score:** 5/5 criteria met in the implementation; 2 defects (CR-01, WR-01) leave plan-level must-haves unmet.

## Judgement on the review findings

- **CR-01 leaves a must-have unmet (BLOCKER for T-40-01).** I confirmed in the code that `UNSAFE_KEYS` has three entries and `out` is `{}`. Plan 40-01 claims the parser is safe against hostile keys and lists T-40-01 as mitigated. It is bypassable. It does not break any ROADMAP success criterion (the dataset, learning and quiz start remain safe), and exploitability is low (needs a compromised or buggy HTTPS backend). It is still a failed claimed mitigation with a trivial fix, so I am reporting `gaps_found` rather than passing it.
- **WR-01 (tests that cannot fail) is a partial gap.** The implementation of SENT-03 and the join rule exists, but the claimed test evidence for "a mid-quiz refresh cannot change sentences" and "join rule holds for every slot" does not constrain behavior. SENT-03 and the SENT-04 join-rule item are therefore code-verified only.
- **WR-02 and WR-03, IN-01..04:** warnings and info, not must-have failures. WR-02 is worth fixing before Phase 41 reads `sentences`.

## Required Artifacts

| Artifact | Status | Details |
|----------|--------|---------|
| `src/sentences/types.ts`, `schema.ts`, `lookup.ts` | EXISTS, SUBSTANTIVE, WIRED | `schema.ts` imported by `remote.ts`; guard defect per CR-01 |
| `src/dataset/remote.ts` | VERIFIED | returns `{ verbs, learning, sentences }` |
| `src/dataset/source.ts` | VERIFIED | all three construction sites carry `sentences` |
| `src/store/useQuizStore.ts` | VERIFIED | snapshot field, initial state, `startQuiz` set |
| `__tests__/fixtures/content-verbs-v1.2.sample.json` | VERIFIED | byte-identical to backend |
| `scripts/preflight.ts` (`checkSentencesParity`) | VERIFIED | see WR-03 (misleading failure advice) |
| `__tests__/contract-fixture-v1.2.test.ts` | PARTIAL | tautological join-rule assertion |
| `40-CONTRACT-RECORD.md` | VERIFIED | content copied below |

## Key Links

| From | To | Status |
|------|----|--------|
| `remote.ts` | `parseSentences` | WIRED |
| `source.ts refreshInBackground` | `fetchRemoteVerbs().sentences` | WIRED |
| `useQuizStore.startQuiz` | `resolveVerbs().sentences` | WIRED |
| `preflight.ts main` | `checkSentencesParity` | WIRED (per record) |

## Data-Flow (Level 4)

Phase 40 has no rendering consumers by design (per-question embedding is Phase 41). Data flows fetch -> `parseSentences` -> `ResolvedVerbs` -> store snapshot. Nothing reads it yet, which is the intended scope.

## Fixture Provenance (SENT-04, D-03) - from 40-CONTRACT-RECORD.md, re-verified

- Source: `/Users/avi/portuguese-verb/portuguese-verb-backend/contracts/content-verbs-v1.2.sample.json`
- Last-change backend commit: `7a97fe1` ("fix(contracts): sort v1.2 fixture verbs like the live API"), confirmed ancestor of backend HEAD (backend HEAD at copy time `c573878`)
- Destination: `__tests__/fixtures/content-verbs-v1.2.sample.json`
- sha256: `d7803364771e639a2240f81d8b613bd95327b7c5368cdd0febee493a2a4ab86f` (re-computed, matches)
- Size: 444,831 bytes (re-measured, matches)
- `cmp` vs backend file: identical (re-run, exit 0)
- `content-verbs-v0.4.sample.json` unchanged (D-02)

### Live parity (D-05/D-06)

Semantic, not byte-level: `npm run preflight` runs `checkSentencesParity`, which parses live `/content/verbs` and the fixture and compares them with an order-sensitive deep-equal. Byte `cmp` against live fails at byte 2 by design (compact vs pretty-printed). Recorded result 2026-11-08 (I did not re-run the live call):

```
PASS /health -> 200 in 266ms
PASS /content/verbs -> 200 in 546ms
PASS /content/verbs sentences parity -> 50 sentence verbs / 1200 slots match fixture; 260654 B decoded in 87ms
PASS /feedback -> 201 in 143ms
PASS /product-feedback -> 201 in 9054ms
5/5 checks passed
```

## Payload Budget (SENT-05, D-07) - from 40-CONTRACT-RECORD.md

Source: backend `docs/performance.md`, section "After - v1.2 Phase 35".

- About 261 KB identity (260,654 B)
- About 39 KB on the wire with `content-encoding: br` (39,195 B)
- Warm p50 about 80-95 ms, warm p95 <= 160 ms
- App content timeout `TIMEOUT_MS = 15_000` in `src/dataset/remote.ts`, unchanged (confirmed). Headroom is roughly two orders of magnitude.
- Re-check 2026-11-08 (`curl -H 'Accept-Encoding: br'`): `39195 0.317444` (39,195 B, 0.317 s total including connection setup).
- No gzip/ETag coordination needed; no client ETag work in this phase (D-08; confirmed no `If-None-Match`/ETag in `remote.ts`).
- Research A4: parsing 1,200 leaves on Hermes estimated at tens of ms, in prefetch's async path; on-device timing deferred to Phase 44.

## Requirements Coverage

| Requirement | Plan(s) | Status | Evidence |
|-------------|---------|--------|----------|
| SENT-01 per-slot tolerant parse | 40-01, 40-03, 40-04 | SATISFIED functionally, with CR-01 hardening gap | `parseSentences`, `remote.ts:45` |
| SENT-02 both remote sites, undefined on local | 40-03 | SATISFIED | `source.ts:25-33,59-66` |
| SENT-03 snapshot at startQuiz, reset clears | 40-03 | SATISFIED in code; mid-quiz test vacuous (WR-01) | `useQuizStore.ts:29,50,65,78` |
| SENT-04 fixture byte copy, commit recorded, semantic parity, sparse tests | 40-02, 40-04 | SATISFIED; join-rule test tautological (WR-01) | cmp, sha256, ancestor check, preflight |
| SENT-05 payload size/time recorded | 40-02 | SATISFIED | record above |

All five IDs are claimed by plans and mapped to Phase 40 in REQUIREMENTS.md. No orphans. (REQUIREMENTS.md still shows them as `Pending`/unchecked; the checkboxes should be updated by the orchestrator once gaps are resolved.)

## Anti-Patterns

| File | Line | Pattern | Severity |
|------|------|---------|----------|
| `src/sentences/schema.ts` | 35, 42, 54 | incomplete prototype guard, inherited-key write (CR-01) | BLOCKER (for T-40-01) |
| `__tests__/contract-fixture-v1.2.test.ts` | ~116-118 | tautological assertion | WARNING |
| `__tests__/useQuizStore.test.ts` | ~300-312 | assertion cannot fail | WARNING |
| `src/store/useQuizStore.ts` | 83-93 | stale snapshot after InsufficientVerbsError (WR-02) | WARNING |
| `scripts/preflight.ts` | 114, 142-156 | parity failure advises blind re-pin (WR-03) | WARNING |

No TBD/FIXME/XXX debt markers were checked beyond the reviewed files; lint and typecheck were reported clean by the review and tsc was re-run clean.

## Human Verification

None required for this phase (no UI). Optional on-device parse timing is already deferred to Phase 44.

## Gaps Summary

Phase 40 achieves its goal behaviorally: every ROADMAP success criterion holds in the code, the fixture provenance reproduces exactly, and the payload budget is recorded. Two defects keep the status at `gaps_found`:

1. **CR-01 (blocker for T-40-01):** the prototype guard is bypassable via inherited keys (`toString`, `valueOf`, `hasOwnProperty`, ...), mutating shared built-ins and dropping that verb's data. Fix with a null-prototype container (or `Map`) and own-key checks, plus tests.
2. **WR-01 (partial):** the join-rule and mid-quiz-snapshot tests cannot fail, so SENT-03 and part of SENT-04 are verified by code reading only.

WR-02 should also be fixed before Phase 41 starts consuming `state.sentences`. A small gap-closure plan (`/gsd:plan-phase --gaps`) covering CR-01, WR-01 and WR-02 would close this phase. No later phase covers these, so nothing is deferred.

---

_Verified: 2026-11-08_
_Verifier: Claude (gsd-verifier)_
