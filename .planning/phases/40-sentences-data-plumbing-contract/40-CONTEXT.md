# Phase 40: Sentences Data Plumbing & Contract - Context

**Gathered:** 2026-11-07
**Status:** Ready for planning

<domain>
## Phase Boundary

The app receives, validates and snapshots the optional `sentences` block from
`GET /content/verbs`, without ever putting the verb dataset, `learning`, or quiz
start at risk. No UX change in this phase.

In scope: SENT-01..05. That means the tolerant per-slot parse (new
`src/sentences/`), carrying `sentences` through both remote result sites in
`src/dataset/source.ts`, the store snapshot and reset, the v1.2 contract fixture
and tests, a live parity check in `scripts/preflight.ts`, and the payload-budget
record.

Out of scope: the `Question` union, per-question sentence embedding, blank
generation (Phase 41), any UI (Phases 42–43), and bundled offline sentences.

Reality since the roadmap was written (2026-11-04): backend v1.2 shipped
2026-11-07. Live serves 50 verbs and 1,200 sentence slots, which is full
coverage, not the 3-verb pilot. The contract shape is unchanged since the pilot.
ROADMAP.md Phase 40 and REQUIREMENTS.md SENT-03/04/05 were reworded in this
discussion to match.

</domain>

<decisions>
## Implementation Decisions

### Contract fixture
- **D-01:** Copy `../portuguese-verb-backend/contracts/content-verbs-v1.2.sample.json` to `__tests__/fixtures/content-verbs-v1.2.sample.json` from backend commit `7a97fe1` or later (backend `origin/main` `cf30067` includes it). `cmp` our copy against the backend file. Expected sha256 is `d7803364771e639a2240f81d8b613bd95327b7c5368cdd0febee493a2a4ab86f`, 444,831 bytes. This was verified 2026-11-07 against backend HEAD `cf30067`; the fixture was last changed in `7a97fe1`.
- **D-02:** Keep `__tests__/fixtures/content-verbs-v0.4.sample.json` unchanged as a frozen regression case: a real pre-sentences payload (no `sentences` key) still parses, with `sentences === undefined`. Add v1.2 beside it; do not repoint or delete the v0.4 tests.
- **D-03:** Record provenance in a comment at the top of the v1.2 contract test: backend commit, sha256 and byte size. Add a Jest assertion on the fixture's sha256 (Node `crypto`) so silent drift fails CI. Also record the commit in this phase's VERIFICATION.
- **D-04:** Look verbs up by `verb` name, never by array index. `verbs[]` is alphabetical in v1.2 (`pôr` comes right after `poder`); older copies used seed order.

### Live parity
- **D-05:** Live parity is **semantic**, not byte-level. Live serves compact JSON (260,654 bytes); the fixture is pretty-printed. Parse both and deep-equal them, with key order and `verbs[]` order included. This was confirmed equal on 2026-11-07, and `cmp` against live fails at byte 2 by design.
- **D-06:** Implement the parity check in `scripts/preflight.ts`, not Jest; Jest stays offline. It fetches `GET /content/verbs`, deep-equals it against the local v1.2 fixture (read through `node:fs`), and reports sentence verb and slot counts. Follow the existing preflight style: its own `BASE_URL` literal, explicit `.ts` import extensions, no Expo/RN imports. It is reusable by Phase 44.

### Payload budget (SENT-05)
- **D-07:** Cite the backend measurement from `docs/performance.md` "After — v1.2 Phase 35": about 261 KB identity (260,654 B), about 39 KB br on the wire (39,195 B; the edge serves `content-encoding: br`), and warm p95 ≤ 160 ms, against our 15 s `TIMEOUT_MS`. An optional quick re-check is fine (the 2026-11-07 spot check took 0.57 s). No gzip/ETag coordination note is needed, and `TIMEOUT_MS` stays unchanged.
- **D-08:** No ETag / `If-None-Match` client work in this phase. That is optional per the handoff and not required by SENT-01..05.

### SENT-03 split
- **D-09:** Phase 40 delivers the store half of SENT-03. `startQuiz` snapshots `sentences` together with `verbs`/`learning`/`source`, a background refresh mid-quiz cannot change the snapshot, and `reset()` clears it. Per-question embedding moves to Phase 41 with the `Question` union, now Phase 41 success criterion 6.

### Sparse coverage tests
- **D-10:** Keep the sparse and omission tests on purpose, even though live coverage is full. Build them in tests by deep-cloning the v1.2 fixture and then deleting slots, tenses or verbs, corrupting leaves, removing the `sentences` key, or setting `version !== 1`. Do not check in extra JSON fixtures. Never assert the 1,200 count in parse or contract tests.

### Offline fallback
- **D-11:** The kickoff decision stands: no bundled sentences. The local fallback has `sentences: undefined` (SENT-02), so the quiz is standard-only offline, the same as `learning`. The handoff's "refresh the offline fallback" suggestion is deferred.

### Carried forward (already decided in research and requirements)
- Per-slot tolerant parse: a strict envelope (`object`, `version: 1`, `verbs` a plain object); each leaf `{ before, after, translation }` validated on its own; failing, non-NFC or unknown-key slots dropped; extra fields allowed. Never throws, and never fails the verb dataset or `learning`. The schema file must document why it departs from `LearningContentSchema`'s all-or-nothing parse.
- Join rule: sentence = `before + verbs[verb].conjugations[tense][subject] + after`. The conjugated word is never inside the slot.
- A missing slot or a missing `sentences` key is still a valid `200`. The slot is simply ineligible.
- Domain layout: a new `src/sentences/{types,schema,lookup}.ts`, following the per-domain `types.ts` convention. No barrel files.

### Claude's Discretion
- The exact `Sentences` type name and shape on `ResolvedVerbs` and the store, matching the `learning: LearningContent | undefined` precedent.
- How much of `lookup.ts` (`getSentence`, `composeSentence`, `composeBlanked`) lands now versus in Phase 41. At minimum, whatever the contract tests need.
- Preflight output wording and exit-code behavior for a parity mismatch, following the existing `checkStatus` style.

</decisions>

<canonical_refs>
## Canonical References

**Downstream agents MUST read these before planning or implementing.**

### Cross-repo contract (backend, read-only)
- `.planning/BACKEND-HANDOFF-v1.2.md`: backend → mobile handoff for v1.2, corrected 2026-11-07 (cmp versus semantic parity)
- `../portuguese-verb-backend/CLAUDE.md` §`GET /content/verbs` → `sentences`: exact shape, join rule, omission semantics, ETag/caching
- `../portuguese-verb-backend/docs/mobile-handoff.md`, entry "2026-11-07 — full sentences dataset (v1.2 Phase 35)": what changed, what mobile should do, live verification
- `../portuguese-verb-backend/docs/performance.md` §"After — v1.2 Phase 35": payload and latency numbers for SENT-05
- `../portuguese-verb-backend/contracts/content-verbs-v1.2.sample.json`: the fixture to copy (commit `7a97fe1`+)

### Mobile planning
- `.planning/REQUIREMENTS.md` SENT-01..05: reworded 2026-11-07
- `.planning/ROADMAP.md` Phase 40 (success criteria reworded 2026-11-07) and Phase 41 criterion 6
- `.planning/research/SUMMARY.md` §Architecture, §Pitfalls, §Resolved Conflicts #3 (per-slot parse)
- `.planning/research/ARCHITECTURE.md`, `.planning/research/PITFALLS.md`: detail behind the summary

</canonical_refs>

<code_context>
## Existing Code Insights

### Reusable Assets
- `src/dataset/remote.ts` `fetchRemoteVerbs()`: already parses `learning` leniently with `safeParse`. Add `sentences` the same way, through the new tolerant parser, and extend the return type.
- `src/learning/schema.ts`: the precedent for an optional remote sub-payload schema. Sentences deliberately differ: per slot, not all-or-nothing.
- `__tests__/contract-fixture.test.ts`: the v0.4 contract test pattern (it reads the fixture with `fs`, mocks `fetch`, and runs the full `fetchRemoteVerbs` path). Mirror it for v1.2.
- `scripts/preflight.ts`: already probes `GET /content/verbs` with its own `BASE_URL` and `CONTENT_BUDGET_MS`. Extend it for the parity check (D-06).

### Established Patterns
- `ResolvedVerbs` carries `learning: LearningContent | undefined`. Add `sentences` alongside it.
- `source.ts` builds remote results in **two** places, `resolve()` and `refreshInBackground()`. Both must pass `sentences` (SENT-02). Missing the second loses sentences after a cold-start retry. The local branch sets `undefined`.
- Store `initialState` uses typed defaults (`undefined as LearningContent | undefined`), and `reset()` spreads `initialState`, so adding the field there gives clearing for free.
- `startToken` superseded-call guard in `startQuiz`: keep it intact.
- `noUncheckedIndexedAccess` is on, so sentence lookups return `T | undefined`.

### Integration Points
- `src/dataset/remote.ts` → `src/dataset/source.ts` (`ResolvedVerbs`) → `src/store/useQuizStore.ts` (`startQuiz` snapshot and `initialState`).
- Tests: `__tests__/dataset-remote.test.ts`, `__tests__/dataset-source.test.ts` (both result sites plus the local fallback), `__tests__/useQuizStore.test.ts` (snapshot, mid-quiz refresh, reset), the v1.2 contract test, and a new `__tests__/sentences-schema.test.ts`.

</code_context>

<specifics>
## Specific Ideas

- Live state verified 2026-11-07: 200, 50 verbs, `learning` present, `sentences.version` 1 with 50 verbs and 1,200 slots; `content-encoding: br`, 39,195 B; strong ETag `"alLbiLSM_OQ_381VwY4N92Pt7I8"`; `cache-control: public, max-age=300`; `If-None-Match` returns 304 with 0 bytes; live deep-equals the fixture.
- `formIndex` is on every remote verb. It isn't needed in this phase, but Phase 41 may use it for tied forms.

</specifics>

<deferred>
## Deferred Ideas

- Bundling sentences into the offline fallback from the v1.2 fixture (the handoff's advisory). Rejected for v1.2 by the kickoff decision; revisit in a later milestone.
- Client-side ETag / `If-None-Match` revalidation for `/content/verbs`. Not needed for the budget.
- Per-question-type score fields on `POST /events`. Deferred in both repos (backlog 999.1).
- ROADMAP Phase 44's "Depends on" line still says the App Store submission is gated on backend v1.2. That gate is already met; reword it when Phase 44 is discussed.

</deferred>

---

*Phase: 40-sentences-data-plumbing-contract*
*Context gathered: 2026-11-07*
