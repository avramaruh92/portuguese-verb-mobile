# Phase 40 Contract Record

Input for VERIFICATION. Recorded 2026-11-08.

## Fixture provenance (SENT-04, D-01/D-03)

- Source: `../portuguese-verb-backend/contracts/content-verbs-v1.2.sample.json`
- Last-change backend commit: `7a97fe1` ("fix(contracts): sort v1.2 fixture verbs like the live API"); confirmed an ancestor of backend HEAD
- Backend HEAD at copy time: `c573878`
- Destination: `__tests__/fixtures/content-verbs-v1.2.sample.json`
- sha256: `d7803364771e639a2240f81d8b613bd95327b7c5368cdd0febee493a2a4ab86f`
- Size: 444,831 bytes
- `cmp` against the backend file: identical (byte copy, no reformatting)
- `__tests__/fixtures/content-verbs-v0.4.sample.json` is unchanged (D-02)

## Live parity (SENT-04, D-05/D-06)

Method: `npm run preflight` runs `checkSentencesParity` in `scripts/preflight.ts`. It parses the live `/content/verbs` body and the local v1.2 fixture and compares them with an order-sensitive deep-equal (`JSON.stringify` equality, so key order and `verbs[]` order both matter). A byte-level `cmp` against live fails at byte 2 by design (live is compact, fixture is pretty-printed), so it is never used. Jest stays offline.

Result on 2026-11-08:

```
PASS /health -> 200 in 266ms
PASS /content/verbs -> 200 in 546ms
PASS /content/verbs sentences parity -> 50 sentence verbs / 1200 slots match fixture; 260654 B decoded in 87ms
PASS /feedback -> 201 in 143ms
PASS /product-feedback -> 201 in 9054ms
5/5 checks passed
```

## Payload budget (SENT-05, D-07)

Source: backend `docs/performance.md`, section "After - v1.2 Phase 35".

- About 261 KB identity (260,654 B)
- About 39 KB on the wire with `content-encoding: br` (39,195 B)
- Warm p50 about 80-95 ms, warm p95 <= 160 ms
- App content timeout `TIMEOUT_MS = 15_000` in `src/dataset/remote.ts`, unchanged. Headroom is roughly two orders of magnitude.

Re-check on 2026-11-08 (`curl -H 'Accept-Encoding: br'`): `39195 0.317444` (39,195 B downloaded, 0.317 s total including connection setup; matches the documented br size).

No gzip/ETag coordination is needed. No client ETag work in this phase (D-08).

Research A4: parsing the 1,200 sentence leaves on Hermes is estimated at tens of ms. It runs in prefetch's async path, off the render path, and is accepted. Optional on-device timing is deferred to Phase 44.
