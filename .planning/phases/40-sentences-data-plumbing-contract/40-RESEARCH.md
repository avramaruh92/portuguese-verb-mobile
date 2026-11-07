# Phase 40: Sentences Data Plumbing & Contract - Research

**Researched:** 2026-11-07
**Domain:** Tolerant remote-payload parsing, Zustand snapshotting, cross-repo contract fixtures (Expo/RN, Zod 4, Jest)
**Confidence:** HIGH (codebase and backend facts verified locally); MEDIUM on Hermes `normalize`

<user_constraints>
## User Constraints (from CONTEXT.md)

### Locked Decisions
- **D-01:** Copy `../portuguese-verb-backend/contracts/content-verbs-v1.2.sample.json` to `__tests__/fixtures/content-verbs-v1.2.sample.json` from backend commit `7a97fe1` or later. `cmp` our copy against the backend file. sha256 `d7803364771e639a2240f81d8b613bd95327b7c5368cdd0febee493a2a4ab86f`, 444,831 bytes.
- **D-02:** Keep `content-verbs-v0.4.sample.json` unchanged as a frozen regression case (no `sentences` key -> `sentences === undefined`). Add v1.2 beside it; do not repoint or delete the v0.4 tests.
- **D-03:** Provenance comment at top of the v1.2 contract test (backend commit, sha256, byte size). Jest assertion on the fixture sha256 via Node `crypto`. Record the commit in this phase's VERIFICATION.
- **D-04:** Look verbs up by `verb` name, never by array index.
- **D-05:** Live parity is semantic (parse both, deep-equal incl. key order and `verbs[]` order). `cmp` against live fails at byte 2 by design.
- **D-06:** Parity check lives in `scripts/preflight.ts`, not Jest. Own `BASE_URL` literal, explicit `.ts` import extensions, no Expo/RN imports; reads fixture via `node:fs`; reports sentence verb and slot counts.
- **D-07:** SENT-05: cite backend measurement (about 261 KB identity = 260,654 B; about 39 KB br = 39,195 B; warm p95 <= 160 ms) vs 15 s `TIMEOUT_MS`. Optional re-check. No gzip/ETag note. `TIMEOUT_MS` unchanged.
- **D-08:** No ETag / `If-None-Match` client work.
- **D-09:** Phase 40 = store half of SENT-03: `startQuiz` snapshots `sentences` with `verbs`/`learning`/`source`; background refresh cannot change it; `reset()` clears it. Per-question embedding is Phase 41.
- **D-10:** Keep sparse/omission tests. Build them by deep-cloning the v1.2 fixture then deleting slots/tenses/verbs, corrupting leaves, removing the `sentences` key, or `version !== 1`. No extra JSON fixtures. Never assert the 1,200 count in parse or contract tests.
- **D-11:** No bundled offline sentences. Local fallback has `sentences: undefined`.
- Carried forward: per-slot tolerant parse (strict envelope: object, `version: 1`, `verbs` plain object; each leaf `{ before, after, translation }` validated on its own; failing, non-NFC or unknown-key slots dropped; extra fields allowed). Never throws, never fails verbs or `learning`. Schema file must document why it departs from `LearningContentSchema`'s all-or-nothing parse. Join rule `before + verbs[verb].conjugations[tense][subject] + after`. Missing slot / missing key is still a valid 200. New `src/sentences/{types,schema,lookup}.ts`, no barrels.

### Claude's Discretion
- Exact `Sentences` type name/shape on `ResolvedVerbs` and the store (match `learning: LearningContent | undefined`).
- How much of `lookup.ts` (`getSentence`, `composeSentence`, `composeBlanked`) lands now vs Phase 41 (minimum: what contract tests need).
- Preflight output wording and exit-code behavior on parity mismatch (follow `checkStatus` style).

### Deferred Ideas (OUT OF SCOPE)
- Bundled offline sentences; client ETag/If-None-Match; per-question-type score fields on `POST /events`; Phase 44 "Depends on" rewording. Also out: `Question` union, blank generation (Phase 41), any UI.
</user_constraints>

<phase_requirements>
## Phase Requirements

| ID | Description | Research Support |
|----|-------------|------------------|
| SENT-01 | Tolerant parse of optional `sentences`; bad data never fails verbs/learning | Per-slot parser design below; wired in `remote.ts` beside the `learning` safeParse |
| SENT-02 | Sentences present on remote (both result sites), absent on local | `source.ts` has TWO remote construction sites (`resolve()` L23-24, `refreshInBackground()` L51-52) plus local branch L26 |
| SENT-03 (store half) | Snapshot at `startQuiz`, immune to refresh, cleared on `reset()` | Add to `QuizStoreState`, `initialState`, `startQuiz` destructure and `set` |
| SENT-04 | v1.2 fixture + contract tests, cmp pin, live semantic parity | Verified pin facts, trimmed-clone test strategy, preflight design |
| SENT-05 | Payload size / 15 s budget record | Backend numbers verified in `docs/performance.md`; record in VERIFICATION |
</phase_requirements>

## Summary

This phase is a small, well-bounded plumbing change that mirrors the existing `learning` path. The only design novelty is the per-slot tolerant parser (departing from `LearningContentSchema`'s all-or-nothing `safeParse`) and the fixture/parity machinery. No new packages are needed (Zod 4.4.3, Jest, Node `crypto`/`fs` already present), so no slopcheck audit applies.

I verified the D-01 pin locally against the backend repo: `contracts/content-verbs-v1.2.sample.json` has sha256 `d7803364...ab86f`, 444,831 bytes; last touched by `7a97fe1` ("sort v1.2 fixture verbs like the live API"); backend HEAD is `c573878` (past `cf30067`, so the pin still holds - only the file's last-change commit matters). Top-level keys are `verbs, learning, sentences`; `sentences` keys are `version, verbs`; there are exactly 1,200 leaves, all with exactly `{before, after, translation}`, all three fields already NFC (0 non-NFC), none with empty `before`/`after`.

**Primary recommendation:** Implement `parseSentences(raw: unknown): Sentences | undefined` as a hand-walked, never-throwing function (strict envelope check, then per-leaf `SlotSchema.safeParse` + NFC check), call it in `fetchRemoteVerbs` next to the `learning` parse, thread `sentences` through all three `ResolvedVerbs` construction sites, and add it to the store's `initialState`/`startQuiz`.

## Architectural Responsibility Map

| Capability | Primary Tier | Secondary Tier | Rationale |
|------------|-------------|----------------|-----------|
| Sentences contract / data | API (backend, read-only) | - | Backend authors and serves; mobile only consumes |
| Tolerant parse / validation | Client domain module (`src/sentences/`) | `src/dataset/remote.ts` (caller) | Framework-free, unit-testable |
| Source resolution (remote vs local) | `src/dataset/source.ts` | - | Owns cache and refresh |
| Session snapshot | Zustand store | - | Existing FETCH-04 snapshot pattern |
| Live parity / budget record | Dev script (`scripts/preflight.ts`) | VERIFICATION doc | Jest stays offline |

## Standard Stack

No new dependencies. Use what is installed.

| Library | Version | Purpose |
|---------|---------|---------|
| zod | 4.4.3 (installed) | Leaf slot schema (`safeParse`) [VERIFIED: .planning/codebase/STACK.md] |
| jest-expo | ~57.0.4 | Test runner; `require("crypto")`, `fs`, `path` are available as in the existing contract test [VERIFIED: __tests__/contract-fixture.test.ts uses fs/path] |
| node:crypto, node:fs | Node 22.23.2 | sha256 assertion; preflight fixture read |

**Package Legitimacy Audit:** No external packages are installed in this phase. Not applicable.

## Architecture Patterns

### Data flow
```
GET /content/verbs -> fetchRemoteVerbs()
   |- validateDataset(payload.verbs)  (throws on bad -> local fallback)   [unchanged]
   |- LearningContentSchema.safeParse(payload.learning) -> learning|undef  [unchanged]
   '- parseSentences(payload.sentences) -> Sentences|undefined (never throws)   [NEW]
        -> { verbs, learning, sentences }
resolve() / refreshInBackground() -> ResolvedVerbs { ..., sentences }   (local branch: sentences: undefined)
startQuiz: const { verbs, learning, sentences, source } = await resolveVerbs(); set({..., sentences})
reset(): set({...initialState}) -> sentences cleared automatically
```

### Recommended structure
```
src/sentences/
  types.ts    # SentenceSlot, Sentences (derived from schema via z.infer where possible)
  schema.ts   # SlotSchema + parseSentences(); header comment on why per-slot (vs learning all-or-nothing)
  lookup.ts   # getSentence(sentences, verb, tense, subject) -> SentenceSlot|undefined; composeSentence(slot, conjugated) = before+conj+after
__tests__/sentences-schema.test.ts, sentences-lookup.test.ts (if lookup lands), contract-fixture-v1.2.test.ts
__tests__/fixtures/content-verbs-v1.2.sample.json
```

### Suggested type
`type Sentences = { version: 1; verbs: Record<string, Partial<Record<Tense, Partial<Record<Subject, SentenceSlot>>>>> }` with `SentenceSlot = { before: string; after: string; translation: string }`. Matches the backend's documented shape [CITED: ../portuguese-verb-backend/CLAUDE.md `sentences` section]. Keep `version` in the type so it mirrors the contract, or drop it after validation; either is fine, but pick one and test it.

### Parser design (prescriptive)
```ts
// src/sentences/schema.ts
// Why per-slot, not all-or-nothing like LearningContentSchema: learning is a small
// closed block where a single bad field means the templates are unusable. Sentences are
// 1,200 independent slots and the contract says a missing slot is just "ineligible".
// One corrupt slot must not discard the other 1,199, and nothing here may ever throw.
const SlotSchema = z.object({ before: z.string(), after: z.string(), translation: z.string().min(1) });
const isNfc = (s: string) => s === s.normalize("NFC");

export function parseSentences(raw: unknown): Sentences | undefined {
  if (!isPlainObject(raw) || raw.version !== 1 || !isPlainObject(raw.verbs)) return undefined;
  const out: Sentences["verbs"] = {};
  for (const [verb, tenses] of Object.entries(raw.verbs)) {
    if (!isPlainObject(tenses)) continue;
    for (const tense of TENSES) {            // iterate KNOWN keys: unknown tense/subject keys are ignored
      const bySubject = tenses[tense];
      if (!isPlainObject(bySubject)) continue;
      for (const subject of SUBJECTS) {
        const r = SlotSchema.safeParse(bySubject[subject]);   // z.object strips extra leaf fields (extra fields allowed)
        if (!r.success) continue;
        const { before, after, translation } = r.data;
        if (![before, after, translation].every(isNfc)) continue;   // D: non-NFC dropped
        ((out[verb] ??= {})[tense] ??= {})[subject] = r.data;
      }
    }
  }
  return Object.keys(out).length ? { version: 1, verbs: out } : undefined;
}
```
Wrap the whole body in try/catch returning `undefined` as a belt-and-braces never-throws guarantee (e.g. getter/proxy weirdness is not expected from `response.json()`, but the cost is one line). `isPlainObject` = `typeof x === "object" && x !== null && !Array.isArray(x)`. Guard against `__proto__`/`constructor` verb keys by creating `out` with `Object.create(null)` or by checking `Object.hasOwn`; this matters because verbs are keyed by arbitrary strings from the network (see Pitfalls).

Decision to make explicit in the plan: the CONTEXT phrase "unknown-key slots dropped; extra fields allowed" is ambiguous. Recommended reading: unknown tense/subject keys are ignored (never surface in output), unknown extra fields inside a leaf are tolerated and stripped. Do NOT use `z.strictObject` for leaves (it would drop a slot the backend later enriches). Flag to user only if they disagree. Also decide whether to drop slots for verbs not present in `verbs[]`: the backend already drops them, and `lookup` is keyed by verb name against the dataset, so cross-checking is optional; not recommended (keeps the parser independent).

Empty strings: backend leaves all have non-empty `before`/`after` in the fixture, but a sentence could legitimately start/end with the blank, so `before`/`after` should allow `""`; require `translation` non-empty. [ASSUMED: the backend contract does not state non-emptiness; the fixture has none empty.]

### remote.ts change
Return type gains `sentences: Sentences | undefined`; add `const sentences = parseSentences(payload.sentences);` after the learning parse. Order matters: it must come after `validateDataset` throws are decided, and nothing in it may throw. Existing `dataset-remote.test.ts` assertions using `toEqual({verbs, learning})` will need `sentences: undefined` (note `toEqual` treats undefined props as equal, `toStrictEqual` does not; check which each test uses).

### source.ts change
Three sites: `resolve()` remote return (L23-24), `refreshInBackground()` `cachedResult = Promise.resolve({...})` (L51-52), local branch (L26, `sentences: undefined`). Add `sentences: Sentences | undefined` to `ResolvedVerbs`. Existing tests in `dataset-source.test.ts` use `toEqual({ verbs, source, learning })` and mock `fetchRemoteVerbs` resolving without `sentences`; a missing key yields `undefined`, so they keep passing under `toEqual`; add explicit tests that the refresh path carries `sentences` (SENT-02 trap named in CONTEXT).

### Store change
Add `sentences: Sentences | undefined` to `QuizStoreState`, `initialState` (`undefined as Sentences | undefined`), and the `startQuiz` destructure and `set`. Keep `startToken` guard untouched. The existing "reset restores every field" equality test (useQuizStore.test.ts L196/L213) should be extended to include `sentences`.

## Don't Hand-Roll

| Problem | Don't Build | Use Instead |
|---------|-------------|-------------|
| Leaf validation | manual typeof chains per field | Zod `SlotSchema.safeParse` |
| Deep equality in preflight | custom walker | `node:util` `isDeepStrictEqual` (does not compare key order) plus an explicit key-order check, or compare `JSON.stringify` of both parsed values (key order and array order sensitive since both were `JSON.parse`d; stringifying canonicalizes whitespace only). Recommended: compare `JSON.stringify(JSON.parse(live))` vs `JSON.stringify(JSON.parse(fixture))` - simple and order-sensitive as D-05 requires. |
| sha256 | custom hashing | `require("crypto").createHash("sha256")` |
| Fixture trimming | extra JSON files | `structuredClone` / `JSON.parse(JSON.stringify(fixture))` in tests (D-10) |

## Common Pitfalls

1. **Missing the second remote site.** `refreshInBackground()` builds its own `ResolvedVerbs` literal. Forgetting it loses sentences after a cold-start retry. Test: first `fetchRemoteVerbs` rejects, second resolves with sentences; call `resolveVerbs()` twice and expect the second result to include them.
2. **`toEqual` hiding missing keys.** `toEqual` ignores `undefined` properties, so a tests asserting "absent on local" pass even if the key is missing; use `expect(result.sentences).toBeUndefined()` and for presence `toBe(sameReference)`.
3. **Prototype-key pollution via network-supplied verb keys.** Assigning `out["__proto__"] = ...` on a plain `{}` mutates the prototype rather than creating a key. Use `Object.create(null)` for the verbs map (or skip those keys). Add a test with a `__proto__` verb key (JSON.parse creates it as an own property).
4. **Array index lookups.** `verbs[]` is alphabetical (`pôr` after `poder`); look up by name (D-04). Note `verbs.find` returns `T | undefined` under `noUncheckedIndexedAccess`.
5. **Hard-coding 1,200.** D-10 forbids it in parse/contract tests. Derive counts by walking the fixture; assert relationships (parsed slot count equals fixture leaf count) instead.
6. **Unicode.** Do not normalize anything (Conventions: dataset kept byte-for-byte). NFC check only drops, never rewrites.
7. **Jest sha256 on read mode.** Read the fixture as a Buffer (`fs.readFileSync(path)` without encoding) for the hash; reading as utf-8 and re-encoding is fine for UTF-8 but a Buffer is exact. Also ensure git does not alter line endings: check no `.gitattributes` `text=auto` rewriting; `cmp` after copy is the guard.
8. **Test for `version !== 1`.** `version: 2` must return `undefined` (whole block), not partial.
9. **Preflight style.** Node type stripping: `scripts/preflight.ts` must keep erasable-syntax only and `.ts` import extensions, no `src/` imports of Expo modules. It currently has `main()` calling `process.exit(1)` on any failure; add the parity as a `CheckResult` so output stays `PASS/FAIL` and the count line.

## NFC in Hermes and Jest

- **Jest/Node:** `String.prototype.normalize("NFC")` is available (Node 22 and the shell's Node 25 both verified: `"é".normalize("NFC") === "é"` -> true) [VERIFIED: local node run]. jest-expo runs tests in Node's V8, so the same behavior applies.
- **Hermes (device):** Hermes' Features doc lists "All ES6 JS library functions" as supported, which includes `String.prototype.normalize`, but the doc does not name `normalize` or its ICU dependence [CITED: github.com/facebook/hermes doc/Features.md; support inferred, MEDIUM]. My recollection is that Hermes implements `normalize` (platform-backed: ICU on Android, Apple APIs on iOS) [ASSUMED]. Mitigation to put in the plan: make the NFC check defensive and fail-open-per-slot-safe, i.e. `typeof "".normalize === "function"`; if absent, skip the NFC filter (do not drop all slots, and do not throw), and add a unit test that stubs `String.prototype.normalize` to throw or be undefined and asserts the parser still returns slots / does not throw. Recommended: wrap the NFC predicate in try/catch returning `true` on error. Optionally verify on a real iOS dev build once (Phase 44 hardening) - not blocking.
- **Fixture:** all 1,200 slots x 3 fields are NFC [VERIFIED: local scan of backend fixture, 0 non-NFC]. Tests for the non-NFC drop should construct the NFD string in-test (`"ação".normalize("NFD")`), not via a fixture.

## Fixture and Contract Test Plan

Copy and pin (commands for the plan):
```bash
cp ../portuguese-verb-backend/contracts/content-verbs-v1.2.sample.json __tests__/fixtures/content-verbs-v1.2.sample.json
cmp ../portuguese-verb-backend/contracts/content-verbs-v1.2.sample.json __tests__/fixtures/content-verbs-v1.2.sample.json && echo CMP_OK
shasum -a 256 __tests__/fixtures/content-verbs-v1.2.sample.json   # expect d7803364...ab86f
git -C ../portuguese-verb-backend log --oneline -1 -- contracts/content-verbs-v1.2.sample.json   # 7a97fe1
git -C ../portuguese-verb-backend merge-base --is-ancestor 7a97fe1 HEAD && echo ANCESTOR_OK
```
[VERIFIED 2026-11-07 locally: file sha256, 444,831 bytes, last-change commit `7a97fe1`; backend HEAD now `c573878`.]

Contract test (new file, e.g. `__tests__/contract-fixture-v1.2.test.ts`; keep the v0.4 test untouched per D-02) should cover:
1. sha256 + byte-length of the fixture equal the pinned values (provenance comment at top: commit `7a97fe1`, sha, size).
2. `validateDataset(fixture.verbs)` valid; `parseSentences(fixture.sentences)` defined; parsed slot count equals independently counted fixture leaves (no hard-coded 1200).
3. Full `fetchRemoteVerbs()` with mocked `fetch` returns `verbs` (50 - existing tests already assert 50 for v0.4; for v1.2 assert equals `fixture.verbs.length`), `learning` defined, `sentences` defined.
4. Join rule: for `falar` (looked up by name), `present_indicative`/`eu`: `before + conjugations.present_indicative.eu + after` equals a non-empty string and equals `getSentence(...)` composition. Also `pôr` by name.
5. Every parsed slot's (verb, tense, subject) resolves to a conjugation in the fixture's `verbs` (join can always be performed) - guards contract drift.
6. Sparse/omission cases from clones (D-10): delete one slot (others intact, deleted slot `undefined`); delete a tense; delete a verb; delete the `sentences` key (verbs + learning still returned, `sentences === undefined`); `version: 2` (-> undefined, verbs/learning still fine); `verbs: []` or non-object; corrupt one leaf (`before: 5`, missing `translation`) -> only that slot dropped; NFD slot dropped; unknown tense/subject key ignored; extra field on leaf tolerated; `sentences: null`/string/array -> undefined; `__proto__` key safe; all-slots-bad -> undefined (matches backend's "no verb survives -> omitted").
7. v0.4 regression: `fetchRemoteVerbs` on the v0.4 fixture gives `sentences === undefined` (add to the v0.4 test file as one extra `it`, or to the new file reading v0.4 - the latter avoids editing the frozen test).

Critical regression for SC1: with a malformed `sentences`, `fetchRemoteVerbs` must still resolve with full `verbs` and `learning`.

## Preflight parity check (D-06)

Add `checkSentencesParity()` returning a `CheckResult`. Fetch `CONTENT_ENDPOINT` (one extra GET, or reuse a single fetch shared with `checkContentVerbs` to avoid doubling; recommended: a dedicated function that does its own fetch, simpler and matches the file's independent-check style), `response.json()`, read the fixture with `readFileSync(new URL("../__tests__/fixtures/content-verbs-v1.2.sample.json", import.meta.url))` or `path` relative to `__dirname` - note `__dirname` is not defined in ESM-under-type-stripping `.ts` files for Node 22 (a `.ts` file with no `"type":"module"` in package.json is treated as CommonJS-or-detected; use `import.meta.url` only if the module is detected as ESM). `scripts/preflight.ts` currently has no imports; simplest reliable choice: `path.resolve(process.cwd(), "__tests__/fixtures/...")` since `npm run preflight` always runs from repo root. [ASSUMED: module-type detection behavior; planner should smoke-run `npm run preflight` to confirm.] Report `PASS /content/verbs sentences parity -> N verbs / M slots match fixture` or `FAIL ... first differing path`. Count verbs/slots by walking `sentences.verbs`. Exit code 1 on mismatch (consistent with existing failure behavior). Mismatch output should say what differs coarsely (e.g. verb counts differ, or "deep-equal failed") - do not dump 260 KB.

Note a parity failure after a legitimate backend content update is expected; the failure message should say to re-copy the fixture from the backend (and update the pin test) rather than treat it as an app bug.

## SENT-05 record (for VERIFICATION)

Backend measurement, 2026-11-07 20:58-21:02 UTC, Portugal, deployed commit `6221623`, from `../portuguese-verb-backend/docs/performance.md` "After - v1.2 Phase 35": identity 260,654 B (baseline 96,983 B), gzip 35,713 B, br 39,195 B per CONTEXT (gzip row verified in the doc; the br row is cited from CONTEXT/D-07 and the handoff), warm p50 about 80-95 ms, p95 <= 160 ms, first request on the pinger-kept instance 136-232 ms [CITED: docs/performance.md, BACKEND-HANDOFF-v1.2.md]. Against `TIMEOUT_MS = 15_000` this is two orders of magnitude of headroom. Optional re-check: `time curl -s -o /dev/null -w '%{size_download} %{time_total}\n' -H 'Accept-Encoding: br' https://portuguese-verb-api-fra.onrender.com/content/verbs`; CONTEXT records a 0.57 s spot check. A Render cold boot is the real tail risk, already handled by the 15 s timeout + WR-01 background retry (note: cold boot is unchanged by this phase).

One behavior worth recording: the larger body means `response.json()` plus a 1,200-leaf Zod parse runs on the JS thread at launch/prefetch. 1,200 small `safeParse` calls are on the order of milliseconds in V8; on Hermes it should be tens of ms [ASSUMED, not measured]. It runs in `prefetch()`'s async path, not blocking the render; no action needed, but a quick `performance.now()` timing in a Jest test is not meaningful for Hermes, so list "device timing" as an optional manual check.

## Code Examples

Source-site pattern (all three sites):
```ts
const { verbs, learning, sentences } = await fetchRemoteVerbs();
return { verbs, source: "remote" as const, learning, sentences };
// local:
return { verbs: localVerbs, source: "local" as const, learning: undefined, sentences: undefined };
```
Mid-quiz refresh immunity test (mirror existing FETCH-04 test at useQuizStore.test.ts L240-L280): start a quiz with `resolveVerbs` mocked to return sentences A, re-point the mock to sentences B, assert `useQuizStore.getState().sentences` still `toBe(A)`; `reset()` -> `toBeUndefined()`.

## Runtime State Inventory
Not a rename/migration phase. None - verified by scope (additive optional field; no persistence exists in the app, per STACK.md "no AsyncStorage"; module-level `cachedResult` is per-process memory).

## Environment Availability

| Dependency | Required By | Available | Version | Fallback |
|------------|------------|-----------|---------|----------|
| Backend sibling repo (read-only) | Fixture copy, pin verification | yes | HEAD `c573878` | - |
| Node | preflight, scripts | yes (shell 25.0.0; project pin 22.23.2) | - | `nvm use` for pin; type stripping needs >= 22.18 |
| Live backend (network) | optional parity / size re-check | not probed this session | - | Skip; parity is optional in Jest, manual in preflight |
| shasum / cmp | pin verification | yes (shasum ran) | - | `node crypto` |

## Validation Architecture

### Test Framework
| Property | Value |
|----------|-------|
| Framework | Jest via `jest-expo` ~57.0.4 (config in package.json `"jest": {"preset": "jest-expo"}`) |
| Config file | package.json |
| Quick run command | `npx jest __tests__/sentences-schema.test.ts __tests__/dataset-remote.test.ts` |
| Full suite command | `npm test && npm run typecheck && npm run lint` |

### Phase Requirements -> Test Map
| Req ID | Behavior | Test Type | Automated Command | File Exists? |
|--------|----------|-----------|-------------------|-------------|
| SENT-01 | Malformed/partial/missing `sentences` still yields full verbs + learning; bad slots dropped; non-NFC dropped; never throws | unit | `npx jest __tests__/sentences-schema.test.ts __tests__/dataset-remote.test.ts` | Wave 0 (new schema test; remote test extended) |
| SENT-01 | End-to-end through `fetchRemoteVerbs` with clones of v1.2 fixture (omit key, version 2, corrupt) | contract | `npx jest __tests__/contract-fixture-v1.2.test.ts` | Wave 0 |
| SENT-02 | Sentences present on `resolve()` remote, present after `refreshInBackground()`, undefined on local | unit | `npx jest __tests__/dataset-source.test.ts` | exists; extend |
| SENT-03 (store) | `startQuiz` snapshots sentences; mid-quiz re-point does not change; `reset()` clears; superseded call not committed | unit | `npx jest __tests__/useQuizStore.test.ts` | exists; extend |
| SENT-04 | Fixture sha256/size pin; fixture passes validateDataset + parseSentences; join rule by verb name; sparse clones | contract | `npx jest __tests__/contract-fixture-v1.2.test.ts` | Wave 0 |
| SENT-04 | Fixture copy equals backend file | shell | `cmp ../portuguese-verb-backend/contracts/content-verbs-v1.2.sample.json __tests__/fixtures/content-verbs-v1.2.sample.json` | manual gate in VERIFICATION |
| SENT-04 | Live semantic parity | script (network) | `npm run preflight` | extend `scripts/preflight.ts` |
| SENT-05 | Payload/timeout record present | doc | `grep -n "260,654\|39,195\|p95" .planning/phases/40-*/40-VERIFICATION.md` | Wave 0 (VERIFICATION write-up) |
| D-02 | v0.4 regression: `sentences === undefined` | unit | `npx jest __tests__/contract-fixture.test.ts` | exists (unchanged) + a regression `it` |
| D-01/D-03 | API host guard unaffected | unit | `npx jest __tests__/api-host-guard.test.ts` | exists |

### Sampling Rate
- Per task commit: `npx jest <touched test files>` plus `npm run typecheck`
- Per wave merge: `npm test && npm run typecheck && npm run lint`
- Phase gate: full suite green plus cmp OK plus (optionally) `npm run preflight` PASS before `/gsd:verify-work`

### Wave 0 Gaps
- [ ] `__tests__/sentences-schema.test.ts` - SENT-01 parser cases (incl. NFC stub, `__proto__`, non-object inputs)
- [ ] `__tests__/contract-fixture-v1.2.test.ts` - SENT-04 (pin + sparse clones)
- [ ] `__tests__/fixtures/content-verbs-v1.2.sample.json` - copied from backend `7a97fe1`+
- [ ] Extend existing source/store/remote tests for sentences
- No framework install needed.

## Security Domain

### Applicable ASVS Categories (Level 1)
| ASVS Category | Applies | Standard Control |
|---------------|---------|-----------------|
| V2/V3/V4 Auth, Session, Access | no | App has no auth (project constraint) |
| V5 Input Validation | yes | Treat `/content/verbs` `sentences` as untrusted: Zod leaf validation, plain-object checks, drop-on-fail, never throw |
| V6 Cryptography | no | sha256 only in test (Node crypto), not a security control |
| V12 Data/Network | yes | HTTPS only, base URL from `src/config/api.ts` (unchanged); preflight keeps its own literal, guarded by api-host-guard test |

### Known Threat Patterns
| Pattern | STRIDE | Mitigation |
|---------|--------|------------|
| Prototype pollution via `__proto__`/`constructor` verb keys | Tampering | `Object.create(null)` map or skip those keys; test |
| Oversized or hostile payload | DoS | Existing 15 s abort; iterate only known tense/subject keys so work is bounded by verbs x 24 |
| Malicious strings rendered later (Phase 42-43) | Tampering/Spoofing | RN `Text` does not interpret markup; NFC filter only; no HTML rendering - nothing needed now |
| Supabase creds / direct DB | - | Not touched; constraint preserved |

## Project Constraints (from CLAUDE.md)
- TypeScript strict + `noUncheckedIndexedAccess`: lookups are `T | undefined`; use `?? ` or justified `!` with comment.
- No barrel files; named exports only in `src/`; relative imports, no extension in `app/src/__tests__`; `.ts` extensions only in `scripts/`.
- Tests live in top-level `__tests__/`, named `<domain>-<module>.test.ts`, one file per module; no `@testing-library/react-native`; pure logic framework-free. No co-located tests.
- Zod is single source of truth: derive types with `z.infer`; avoid bare `.parse` on external input (use `safeParse`).
- No `console.*` in `app/` or `src/` (allowed in `scripts/`).
- Never normalize dataset Unicode.
- Do not change `expo.slug`, `buildNumber`, or add Supabase credentials. Do not change `TIMEOUT_MS` (D-07).
- Comments explain why and cite D-/SENT- IDs; use `//` not JSDoc.
- Run `npm run lint`, `typecheck`, `test` before commit; React Compiler lint rules apply to any component code (none here).
- Per-domain `types.ts` + logic files; `src/sentences/` folder is lowercase single-word (OK).
- Follow GSD workflow for edits; save MCP completion notes per CLAUDE.md lifecycle.

## State of the Art
| Old | Current | Impact |
|-----|---------|--------|
| 72-sentence 3-verb pilot, seed-ordered `verbs[]` | 50 verbs / 1,200 slots, alphabetical `verbs[]` | Look up by name; do not assume sparse coverage |
| `cmp` against live | Semantic parity | Live is compact JSON (260,654 B), fixture pretty (444,831 B) |

## Assumptions Log

| # | Claim | Section | Risk if Wrong |
|---|-------|---------|---------------|
| A1 | Hermes implements `String.prototype.normalize` on both platforms | NFC section | If absent/throws, the unguarded check would throw or drop everything; mitigated by defensive guard |
| A2 | `before`/`after` may legitimately be empty strings; `translation` non-empty | Parser design | If backend guarantees non-empty, allowing empty is merely more permissive; if a slot can legitimately be empty, requiring non-empty would wrongly drop it |
| A3 | Reading the fixture in preflight via `process.cwd()` is more robust than `import.meta.url`/`__dirname` under Node type stripping | Preflight | Planner should smoke-run `npm run preflight` |
| A4 | Parse cost of 1,200 leaves on Hermes is tens of ms | SENT-05 | Low; off the render path |
| A5 | "Unknown-key slots dropped; extra fields allowed" means unknown tense/subject keys ignored, unknown leaf fields stripped | Parser design | Behavioral nuance; confirm with user if they meant otherwise |

## Open Questions

1. **Does Hermes on the shipped iOS build support `normalize`?** Known: ES6 library functions are listed supported; unnamed explicitly. Recommendation: defensive guard now; optionally verify once on a device in Phase 44.
2. **How much of `lookup.ts` now?** Recommendation: ship `getSentence` and `composeSentence` (needed for join-rule contract tests); defer `composeBlanked` to Phase 41.
3. **Type name:** recommend `Sentences` (envelope) and `SentenceSlot`; field name `sentences` on `ResolvedVerbs` and store.

## Sources

### Primary (HIGH)
- Local codebase: `src/dataset/source.ts`, `remote.ts`, `src/learning/schema.ts`, `src/store/useQuizStore.ts`, `scripts/preflight.ts`, `__tests__/contract-fixture.test.ts`, `dataset-source.test.ts`, `useQuizStore.test.ts`
- Backend repo (read-only, local): `contracts/content-verbs-v1.2.sample.json` (sha256, size, git log, NFC scan, shape scan), `CLAUDE.md` `sentences` section, `docs/performance.md` "After - v1.2 Phase 35"
- `.planning/BACKEND-HANDOFF-v1.2.md`, `40-CONTEXT.md`

### Secondary (MEDIUM)
- github.com/facebook/hermes `doc/Features.md` (ES6 library functions supported; `normalize` not named)

## Metadata
**Confidence:** Standard stack HIGH (no new deps); Architecture HIGH (direct code reading); Pitfalls HIGH; Hermes normalize MEDIUM.
**Research date:** 2026-11-07
**Valid until:** 30 days, or until the backend changes the sentences contract/fixture.
