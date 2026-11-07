# Phase 40: Sentences Data Plumbing & Contract - Pattern Map

**Mapped:** 2026-11-07
**Files analyzed:** 17 (6 new source/test/fixture, 11 modified)
**Analogs found:** 16 / 17 (fixture copy has no code analog; it is a `cp` + `cmp`)

## File Classification

| New/Modified File | Role | Data Flow | Closest Analog | Match Quality |
|---|---|---|---|---|
| `src/sentences/types.ts` (new) | model (types) | transform | `src/learning/types.ts` | exact |
| `src/sentences/schema.ts` (new) | utility (tolerant parser) | transform | `src/learning/schema.ts` (departs: per-slot, never throws) | role-match |
| `src/sentences/lookup.ts` (new) | utility (pure) | transform | `src/learning/explain.ts` (pure, returns `T \| undefined`) | role-match |
| `src/dataset/remote.ts` (mod) | service | request-response | itself, `learning` safeParse lines 37-40 | exact |
| `src/dataset/source.ts` (mod, 3 sites) | service | request-response | itself, lines 8-12, 21-28, 47-60 | exact |
| `src/store/useQuizStore.ts` (mod) | store | event-driven | itself, `learning` field | exact |
| `__tests__/fixtures/content-verbs-v1.2.sample.json` (new) | fixture | file-I/O | `__tests__/fixtures/content-verbs-v0.4.sample.json` | exact |
| `__tests__/contract-fixture-v1.2.test.ts` (new) | test | request-response (mocked fetch) | `__tests__/contract-fixture.test.ts` | exact |
| `__tests__/sentences-schema.test.ts` (new) | test | transform | `__tests__/dataset-remote.test.ts` (unit style) | role-match |
| `__tests__/sentences-lookup.test.ts` (new, if lookup lands) | test | transform | `__tests__/quiz-engine.test.ts` style | role-match |
| `__tests__/dataset-remote.test.ts` (mod) | test | request-response | itself | exact |
| `__tests__/dataset-source.test.ts` (mod) | test | request-response | itself, WR-01 block L96-116 | exact |
| `__tests__/useQuizStore.test.ts` (mod) | test | event-driven | itself, FETCH-04 block L240+ | exact |
| `scripts/preflight.ts` (mod) | script | request-response | itself, `checkStatus` / `checkContentVerbs` | exact |
| `40-VERIFICATION.md` SENT-05 record | doc | n/a | none | no analog |

## Pattern Assignments

### `src/sentences/types.ts` (types)

**Analog:** `src/learning/types.ts` (interfaces, `import type` from `../dataset/types`, `version: 1` literal).

```typescript
import type { Subject, Tense } from "../dataset/types";

export interface LearningContent {
  version: 1;
  templates: LearningTemplates;
  verbs: Record<string, VerbLearningEntry>;
}
```

Apply:
```typescript
export interface SentenceSlot { before: string; after: string; translation: string }
export interface Sentences {
  version: 1;
  verbs: Record<string, Partial<Record<Tense, Partial<Record<Subject, SentenceSlot>>>>>;
}
```
Convention note: the Zod-is-source-of-truth rule says derive `SentenceSlot` via `z.infer<typeof SlotSchema>` and export it from types.ts (see `src/feedback/types.ts`). Either is fine, pick one.

### `src/sentences/schema.ts` (tolerant parser)

**Analog:** `src/learning/schema.ts` lines 1-6 for imports and enums.

```typescript
import { z } from "zod";
import { TENSES, SUBJECTS, type Tense, type Subject } from "../dataset/types";
const TenseEnum = z.enum(TENSES as unknown as [Tense, ...Tense[]]);
```
For iterating, use `TENSES`/`SUBJECTS` arrays directly (known keys only). Leaf: `z.object({ before: z.string(), after: z.string(), translation: z.string().min(1) })` (`z.object` strips unknown leaf fields; do not use `strictObject`).

Departure to document in a header `//` comment (no JSDoc): `LearningContentSchema` (L19-29) is a single all-or-nothing `z.object` that `remote.ts` handles with one `safeParse`. Sentences are 1,200 independent slots, so use a hand-walked function `parseSentences(raw: unknown): Sentences | undefined`, which never throws (wrap in try/catch returning `undefined`). Follow RESEARCH.md "Parser design" for the code. Extra rules from research:
- `Object.create(null)` for the verbs map (or skip `__proto__`/`constructor` keys).
- NFC predicate wrapped defensively (`try { return s === s.normalize("NFC") } catch { return true }`) for Hermes risk.
- Conventions: named exports only, `//` comments citing D-/SENT- IDs, no `console.*`.

### `src/sentences/lookup.ts`

**Analog:** pure `T | undefined` selectors (`selectExplanation` in `src/learning/explain.ts`). Minimum now: `getSentence(sentences, verb, tense, subject): SentenceSlot | undefined` and `composeSentence(slot, conjugated) = slot.before + conjugated + slot.after`. Defer `composeBlanked` to Phase 41. With `noUncheckedIndexedAccess`, chain `sentences?.verbs[verb]?.[tense]?.[subject]` (no `!` needed).

### `src/dataset/remote.ts` (modify)

**Analog:** itself. Existing imports L1-5 and learning parse L37-40:
```typescript
import { LearningContentSchema } from "../learning/schema";
import type { LearningContent } from "../learning/types";
...
const learningResult = LearningContentSchema.safeParse(payload.learning);
const learning = learningResult.success ? learningResult.data : undefined;

return { verbs: payload.verbs as Verb[], learning };
```
Change: add `import { parseSentences } from "../sentences/schema"; import type { Sentences } from "../sentences/types";`, extend return type (L10-13) with `sentences: Sentences | undefined`, add `const sentences = parseSentences(payload.sentences);` after the learning lines, return `{ verbs, learning, sentences }`. Must come after the `validateDataset` throw and must not throw.

### `src/dataset/source.ts` (modify, THREE sites)

**Analog:** itself.
- Interface L8-12: add `sentences: Sentences | undefined;` and `import type { Sentences } from "../sentences/types";`.
- Site 1, `resolve()` L23-26:
```typescript
const { verbs, learning } = await fetchRemoteVerbs();
return { verbs, source: "remote" as const, learning };
} catch {
return { verbs: localVerbs, source: "local" as const, learning: undefined };
```
Become `{ verbs, learning, sentences }` / `sentences: undefined` on local.
- Site 2, `refreshInBackground()` L51-52 (the easy-to-miss one, SENT-02 trap):
```typescript
const { verbs, learning } = await fetchRemoteVerbs();
cachedResult = Promise.resolve({ verbs, source: "remote" as const, learning });
```
Must destructure and pass `sentences` too.

### `src/store/useQuizStore.ts` (modify)

**Analog:** itself, `learning` field. Four touch points:
- Import (L8): `import type { Sentences } from "../sentences/types";`
- `QuizStoreState` (L24): `sentences: Sentences | undefined;`
- `initialState` (L44): `sentences: undefined as Sentences | undefined,` (`reset()` L112-114 spreads `initialState`, so clearing is free).
- `startQuiz` L59 and L62-73:
```typescript
const { verbs, learning, source } = await resolveVerbs();
if (token !== startToken) return; // superseded by a newer call
...
set({ ..., verbs, learning, source });
```
Add `sentences` to both destructure and `set`. Leave the `startToken` guard and the error branch untouched.

### `__tests__/contract-fixture-v1.2.test.ts` (new)

**Analog:** `__tests__/contract-fixture.test.ts`. Copy imports L1-6, fixture read L8-12, and the mocked-fetch pattern L31-49:
```typescript
import fs from "fs";
import path from "path";
const raw = fs.readFileSync(path.join(__dirname, "fixtures/content-verbs-v0.4.sample.json"), "utf-8");
const fixture = JSON.parse(raw) as { verbs: any[]; learning: unknown };
...
globalThis.fetch = jest.fn().mockResolvedValue({ ok: true, status: 200, json: async () => fixture }) as unknown as typeof fetch;
try { const result = await fetchRemoteVerbs(); ... } finally { globalThis.fetch = originalFetch; jest.clearAllMocks(); }
```
Adaptations: point at v1.2 fixture; top-of-file provenance comment (backend commit `7a97fe1`, sha256 `d7803364771e639a2240f81d8b613bd95327b7c5368cdd0febee493a2a4ab86f`, 444,831 bytes); sha256/size assertion via `crypto.createHash("sha256")` on a Buffer read (no encoding); look up `falar`/`pôr` by name using `fixture.verbs.find((v) => v.verb === "falar")` as in L52-53 (D-04); sparse cases via `JSON.parse(JSON.stringify(fixture))` clones (D-10); never assert 1,200, instead count leaves by walking the fixture. Add the v0.4 regression (`sentences === undefined`) here, leaving the frozen v0.4 test untouched. Wrap fetch mock in a small helper to avoid repeating the try/finally per case.

### `__tests__/sentences-schema.test.ts` (new)

**Analog:** `__tests__/dataset-remote.test.ts` (typed sample objects at top, plain `describe/it`). Cases per RESEARCH.md: non-object inputs, `version: 2`, bad leaf only drops that slot, NFD string built in-test (`"ação".normalize("NFD")`), unknown tense/subject key, extra leaf field, `__proto__` key (via `JSON.parse`), all-bad -> `undefined`, stubbed `String.prototype.normalize` throwing (restore in `finally`).

### `__tests__/dataset-remote.test.ts` (modify)

Sample objects at L1-30 are typed (`LearningContent`). Add a sentences sample and cases: malformed `sentences` still resolves verbs+learning; check each existing `toEqual({verbs, learning})` (`toEqual` ignores `undefined` props so they keep passing).

### `__tests__/dataset-source.test.ts` (modify)

**Analog:** itself. Mocking is `jest.mock("../src/dataset/remote");` (L4), values via `fetchRemoteVerbs.mockResolvedValue({ verbs: [sampleRemoteVerb], learning: undefined })` (L54). Mirror the WR-01 retry block (L96-116: first call `mockRejectedValueOnce`, then `mockResolvedValueOnce`) to assert `refreshInBackground` carries `sentences`; mirror L179-200 ("flows a non-undefined learning value") for `sentences`. Use `expect(result.sentences).toBe(sampleSentences)` and `toBeUndefined()` for local (not `toEqual`, per Pitfall 2). Update existing mocks to include `sentences: undefined` for type correctness.

### `__tests__/useQuizStore.test.ts` (modify)

**Analog:** itself, `jest.mock("../src/dataset/source")` L9, `mockedResolveVerbs.mockResolvedValue({ verbs, source, learning })` L79/L112-116, reset test L197-210, FETCH-04 snapshot block L240+. Add `sentences` to the mock values (see typecheck warning below), a snapshot test, a re-point-mock-mid-quiz test (`toBe(A)`), and extend the reset test with `expect(state.sentences).toBeUndefined()`.

### `scripts/preflight.ts` (modify)

**Analog:** itself. Constants L1-10, `CheckResult` L32-37, `checkStatus` error handling L60-66, `main` aggregation L93-116:
```typescript
async function checkContentVerbs(): Promise<CheckResult> {
  return checkStatus("/content/verbs", CONTENT_ENDPOINT, 200, CONTENT_BUDGET_MS);
}
```
Add `checkSentencesParity(): Promise<CheckResult>` modelled on `checkStatus` (AbortController + `TIMEOUT_MS`, try/catch/finally with `clearTimeout`, label/ok/actual/expected). Add `import { readFileSync } from "node:fs";` at the top (file currently has no imports; scripts use `node:` built-ins and explicit `.ts` extensions, erasable syntax only, no Expo/RN imports). Read the fixture with `path.resolve(process.cwd(), "__tests__/fixtures/content-verbs-v1.2.sample.json")`, smoke-run `npm run preflight`. Compare `JSON.stringify(live)` to `JSON.stringify(JSON.parse(fixtureText))` (order-sensitive per D-05). Report verb and slot counts by walking `sentences.verbs`; do not dump the payload; on FAIL say "re-copy fixture from backend". Append it to the `results` array in `main()`.

## Shared Patterns

### Never-throw optional sub-payload
**Source:** `src/dataset/remote.ts` L37-38 (`safeParse` -> `undefined`). **Apply to:** `parseSentences` call site; verbs and `learning` must survive any `sentences` defect.

### Dataset snapshot immutability (FETCH-04)
**Source:** `src/store/useQuizStore.ts` L59-73. **Apply to:** `sentences` in `startQuiz`; no other write path.

### Result-type propagation
**Source:** `ResolvedVerbs` in `src/dataset/source.ts` L8-12. Every construction literal (3 in source.ts, all `mockResolvedValue` literals in tests) must include `sentences` once the field is required.

### Fetch mock pattern in Jest
**Source:** `__tests__/contract-fixture.test.ts` L31-49 (`as unknown as typeof fetch`, restore in `finally`).

### Conventions
Named exports only, no barrels, relative imports with no extension in `src/`/`__tests__` (`.ts` extension only in `scripts/`), `import type` for types, `//` comments citing D-/SENT- IDs, no `console.*` in `src/`, no Unicode normalization of data (NFC check drops only).

## Risks for Planner

- **Typecheck breakage:** if `sentences` is required on `ResolvedVerbs`, the existing typed mocks (`mockedResolveVerbs.mockResolvedValue({ verbs, source, learning })` throughout `useQuizStore.test.ts` and `fetchRemoteVerbs.mockResolvedValue({ verbs, learning })` in `dataset-source.test.ts`) fail `npm run typecheck`. Either update every literal in the same plan as the type change, or declare the field required and fix the tests in the same wave. Do not split these across waves.
- `jest-expo` runs in Node, so `normalize` passes in tests; the Hermes risk is only mitigated by the defensive guard.

## No Analog Found

| File | Role | Data Flow | Reason |
|---|---|---|---|
| `__tests__/fixtures/content-verbs-v1.2.sample.json` | fixture | file-I/O | Byte copy from `../portuguese-verb-backend/contracts/` via `cp` + `cmp` + `shasum -a 256` (commands in RESEARCH.md "Fixture and Contract Test Plan") |
| `40-VERIFICATION.md` SENT-05 section | doc | n/a | Cite figures from RESEARCH.md "SENT-05 record" (260,654 B identity, 39,195 B br, p95 <= 160 ms, vs `TIMEOUT_MS = 15_000`) |

## Metadata

**Analog search scope:** `src/dataset`, `src/learning`, `src/store`, `__tests__`, `scripts`
**Files scanned:** 7 read in full, 3 grepped
**Pattern extraction date:** 2026-11-07
