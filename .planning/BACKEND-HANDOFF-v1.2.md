# Backend → Mobile handoff: v1.2 sentences are fully live

**Written:** 2026-11-07, from the backend session (`../portuguese-verb-backend`) right after backend milestone v1.2 closed (tag `v1.2`, `origin/main` = `cf30067`).
**Read before:** `/gsd:discuss-phase 40`. Mobile's v1.2 roadmap (2026-11-04) was planned against the 72-sentence pilot, and several of its assumptions are now out of date.

---

## TL;DR

- The backend is **done**. `GET /content/verbs` on https://portuguese-verb-api-fra.onrender.com serves **all 50 verbs / 1,200 sentence slots**, not the 3-verb pilot.
- The contract shape is **unchanged** since the pilot. Only coverage grew.
- Phase 44's release gate ("backend must be serving the sentence set from the live API") is **already met**.
- Start the normal loop: `/gsd:discuss-phase 40` → `/gsd:plan-phase 40` → `/gsd:execute-phase 40`, then 41 → 44 in order.

## Where the contract lives (read these, don't copy them blindly)

- `../portuguese-verb-backend/docs/mobile-handoff.md`, entry **"2026-11-07 — full sentences dataset (v1.2 Phase 35)"**: what changed, what mobile should do, and the live verification.
- `../portuguese-verb-backend/docs/ENDPOINTS.md`, section `GET /content/verbs` → `sentences`: the exact shape, join rule and omission semantics.
- `../portuguese-verb-backend/contracts/content-verbs-v1.2.sample.json`: the full fixture (see the pin below).
- `../portuguese-verb-backend/docs/performance.md`, section **"After — v1.2 Phase 35"**: payload and latency numbers.

Contract recap:
- `sentences` is an **optional** top-level sibling of `verbs` and `learning`: `{ version: 1, verbs: { [verb]: { [tense]: { [subject]: { before, after, translation } } } } }`.
- **Join rule:** sentence = `before + verbs[verb].conjugations[tense][subject] + after`. The conjugated word is never inside the slot.
- **Missing slot = ineligible** for both the example sentence and fill-in-the-blank. The whole `sentences` key can also be absent. Either way the response is still `200`, never a `500`.
- `Tense`/`Subject` literals match `conjugations` exactly: `present_indicative | preterite | imperfect | future` and `eu | tu | ele_ela | nos | voces | eles_elas`.

## Changes since mobile planned, by phase

### Phase 40: Sentences Data Plumbing & Contract

1. **Coverage is complete, not sparse.** All 1,200 slots exist live. Keep the sparse-coverage tests anyway, since omission semantics are still the contract and the backend may legitimately omit a slot. Don't size anything assuming most slots are missing.
2. **Fixture pin (criterion 4).** Copy from the backend at commit **`7a97fe1` or later** (`origin/main` `cf30067` includes it). Record the commit.
   - sha256 `d7803364771e639a2240f81d8b613bd95327b7c5368cdd0febee493a2a4ab86f`, 444,831 bytes.
   - `7a97fe1` sorted `verbs[]` alphabetically, so the fixture holds the **same JSON as the live response**, including key order and `verbs[]` order (`pôr` sits right after `poder`, following Postgres collation). Older copies had seed order (`falar, comer, …`) with otherwise identical content.
   - **Correction (2026-11-07):** this note originally said "byte-identical to live", which was wrong. The fixture is pretty-printed (444,831 bytes) and live is compact JSON (260,654 bytes), so `cmp` against live fails at byte 2. **`cmp` applies only between mobile's copy and the backend fixture.** Live parity is a semantic check: parse both, then compare with deep equality.
   - **Look verbs up by `verb` name, never by array index.**
3. **Payload vs the 15 s budget (criterion 5).** Already measured by the backend from Portugal against live, so mobile can cite or re-check it:
   - About 261 KB uncompressed; **about 39 KB on the wire** (the edge serves `content-encoding: br`).
   - Warm `GET /content/verbs` p50 about 80–95 ms, p95 ≤ 160 ms; first request on the pinger-kept instance 136–232 ms.
   - That is far inside 15 s, so **no gzip/ETag coordination is needed**. The backend decided against server-side compression because the edge already compresses.
4. **ETag / 304.** On compressed (br) responses, which is what a real client gets, the ETag is **strong**: `"alLbiLSM_…"`. Cloudflare weakens it to `W/"…"` only on uncompressed responses. **Send back whatever you received in `If-None-Match`, verbatim.** Both forms return `304` with an empty body. `Cache-Control: public, max-age=300`.

### Phases 41–43: Question engine, example panel, fill-in-the-blank

- With full coverage, nearly every question will have a sentence. The "up to 5 fill-in-the-blank" cap and the example panel will trigger on almost every quiz. Test the **no-sentence** path deliberately with fixtures; real data will rarely hit it.
- Authoring guarantees the backend enforces at CI time, which mobile can rely on but should not re-validate:
  - an explicit subject in each sentence;
  - a tense cue (imperfect cues open the sentence);
  - exactly one blank;
  - PT-PT only (BR-PT denylist);
  - A1–A2 vocabulary and a short length cap;
  - no alcohol or 18+ content (App Store rating).
- `formIndex` is still on every verb if the engine needs to drop tied forms (e.g. `falam` = `voces` and `eles_elas`).

### Phase 44: Hardening & Release (Lafa 1.1.0)

- **The backend gate is satisfied now.** The App Store submission isn't waiting on the backend.
- **Criterion 4 is a cross-repo write.** It adds a hand-off entry to `../portuguese-verb-backend/docs/mobile-handoff.md`.
  - **Commit it in the backend repo but do not push.** A backend push is a Render deploy and needs the owner's explicit go-ahead.
  - Alternatively, write the entry text and hand it to a backend session.
  - Follow the existing log style: newest entry first, `## YYYY-MM-DD — …`, then What changed / What mobile should do / Live verification.

## Cross-repo rules (unchanged)

- Mobile never holds Supabase credentials or writes to Supabase directly. All writes go through the API.
- The local verb dataset is an offline fallback only. Any non-200 or timeout means falling back to it.
- **Optional:** refresh the offline fallback from the v1.2 fixture so offline play also has sentences (mobile's choice).
- Deferred, to be built together later: per-question-type score fields on `POST /events`. They're not part of either repo's v1.2.

## Backend state at handoff

- Live: Render Frankfurt `portuguese-verb-api-fra`; code `6221623`; latest deploy `cf30067` (docs and tooling only since then, same body and ETag).
- Live check at 21:38Z on 2026-11-07: warm 3/3 pass, `50 verbs valid, sentences 50 verbs/1200 slots`, ETag 304 ok.
- Backend milestone records: `../portuguese-verb-backend/.planning/MILESTONES.md` (v1.2) and `.planning/milestones/v1.2-*`.
- The shared memory MCP has the final contract decision ("Sentences contract final: 50 verbs / 1,200 slots, strict gate, no server-side compression") and the completion notes under repo `portuguese-verb-api`.
