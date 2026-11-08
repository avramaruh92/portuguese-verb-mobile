---
phase: 40-sentences-data-plumbing-contract
reviewed: 2026-11-08T10:28:45Z
depth: standard
files_reviewed: 9
files_reviewed_list:
  - src/sentences/schema.ts
  - src/sentences/lookup.ts
  - src/store/useQuizStore.ts
  - scripts/preflight.ts
  - __tests__/sentences-schema.test.ts
  - __tests__/sentences-lookup.test.ts
  - __tests__/contract-fixture-v1.2.test.ts
  - __tests__/useQuizStore.test.ts
  - __tests__/useQuizStore-snapshot.test.ts
findings:
  critical: 0
  warning: 1
  info: 4
  total: 5
status: issues_found
---

# Phase 40: Code Review Report (re-review after gap closure 40-05 / 40-06)

**Reviewed:** 2026-11-08T10:28:45Z
**Depth:** standard
**Files Reviewed:** 9
**Status:** issues_found

## Summary

This is a re-review of the gap-closure changes, diff `b39aa69..HEAD`, against the prior report (commit `16d071c`). The 5 in-scope suites pass (89 tests) and `tsc --noEmit` is clean.

The critical finding is fixed. `parseSentences` now builds null-prototype containers at all three levels and reads input maps by own property only. `getSentence` checks own properties at the verb, tense and subject levels. New tests cover 7 inherited names and assert that the built-ins stay unmodified. All prior warnings are resolved.

One new warning comes from the fix itself. The parsed `Sentences` object is now null-prototype at runtime, but its declared type is a normal `Record`. Code that typechecks can still throw at runtime. I confirmed this with a throwaway probe test, which I deleted afterwards: `out.verbs.hasOwnProperty("falar")` throws `TypeError: ... is not a function`, and `String(out.verbs.falar)` throws `Cannot convert object to primitive value`. Nothing in `app/` or `src/` reads `sentences` yet. Phase 41 will be the first consumer, so this should be addressed before then.

## Prior Findings Status

| ID | Prior finding | Status | Evidence |
|----|---------------|--------|----------|
| CR-01 | Incomplete prototype guard; inherited verb keys wrote onto built-ins | **Resolved** | `src/sentences/schema.ts:54,66-75` uses `Object.create(null)` containers plus `hasOwn`. `ownValue` reads input by own property (`:39-41,59,62`). Tests at `__tests__/sentences-schema.test.ts` "inherited-name verb keys (T-40-01)" check 7 keys, null prototypes, and own-property input reads. See WR-01 for a side effect of this fix. |
| WR-01a | Tautological join-rule test | **Resolved** | `__tests__/contract-fixture-v1.2.test.ts` now asserts 3 literal composed sentences, including `pôr/preterite/ele_ela`. It also checks every fixture slot with a Unicode whole-word boundary, and the `checked === countLeaves(...)` assertion confirms that every raw leaf survived parsing. |
| WR-01b | Tautological mid-quiz snapshot test | **Resolved (one caveat, IN-01)** | The false claim was removed from `useQuizStore.test.ts`. The new `__tests__/useQuizStore-snapshot.test.ts` drives the real `source.ts` with a background refresh that lands mid-quiz. |
| WR-02 | InsufficientVerbsError start left a stale snapshot | **Resolved** | `src/store/useQuizStore.ts:94-97` clears `verbs`, `learning`, `sentences` and `source`. A regression test was added (`useQuizStore.test.ts`, "an InsufficientVerbsError start after a successful session clears the stale snapshot"). |
| WR-03 | Preflight parity mislabeled; pushed a blind re-pin | **Resolved** | `scripts/preflight.ts:114` is labeled `/content/verbs fixture parity`. Lines 152-167 report which sections differ and the first differing `verbs[i]` with its name. The advice now says "inspect the diff; re-copy ... only if the backend change is intended". |
| IN-01 | NFD verb keys kept | **Resolved** | `schema.ts:56` adds `!isNfc(verb)`, and a test was added ("drops NFD verb keys and keeps NFC siblings"). |
| IN-02 | Test sample slots violate join spacing | **Unresolved** | Carried forward as IN-02 below. |
| IN-03 | Preflight fixture path depends on cwd | **Accepted** | Documented at `scripts/preflight.ts:15-17`. `npm run` always runs scripts from the package root, so the documented entry point works. Running `node scripts/preflight.ts` from a subdirectory still gives a generic ENOENT error. Not re-counted. |
| IN-04 | Hand-written `Sentences` envelope with a type-only cycle and no comment | **Unresolved** | `src/sentences/types.ts` is unchanged. Carried forward as IN-03 below, and it is now related to WR-01. |

## Warnings

### WR-01: The parsed `Sentences` object is null-prototype, but its type says it is a plain `Record`, so code that typechecks can throw

**File:** `src/sentences/schema.ts:54,67,72`, `src/sentences/types.ts:7-10`
**Issue:** The CR-01 fix casts `Object.create(null)` to `Sentences["verbs"]` and its nested types. TypeScript gives every object type the apparent members of `Object`, so `sentences.verbs.hasOwnProperty(v)`, `sentences.verbs[v].toString()`, `` `${byTense}` `` and `String(bySubject)` all compile. On data from `parseSentences` they throw a `TypeError`, which I confirmed with the probe described above. The same type also describes the plain-prototype objects that tests and hand-built fixtures create (for example `__tests__/sentences-lookup.test.ts`, `useQuizStore.test.ts`). So one type now covers two runtime shapes, and a Phase 41 consumer tested against hand-built fixtures would pass in Jest and crash in production on remote data. This is also why the new tests round-trip through `JSON.parse(JSON.stringify(...))` before `toEqual`.
**Fix:** The preferred option is to return plain-prototype objects that are still safe. Accumulate into `Map`s, then materialize with `Object.fromEntries`. `Object.fromEntries` uses CreateDataProperty, so `toString` becomes an own data property, the shared built-ins are never touched, and even `__proto__` would become an own key rather than triggering the setter:
```ts
const acc = new Map<string, Map<Tense, Map<Subject, SentenceSlot>>>();
// ... same loops, acc.get(verb) ?? acc.set(verb, new Map()).get(verb)!, etc.
const out = Object.fromEntries(
  [...acc].map(([verb, tenses]) => [
    verb,
    Object.fromEntries([...tenses].map(([t, subs]) => [t, Object.fromEntries(subs)])),
  ]),
) as Sentences["verbs"];
```
`getSentence`'s own-property checks keep `"toString"` from resolving to the inherited function on a plain object. If you keep null prototypes instead, document them on `Sentences` in `types.ts` ("null-prototype at runtime: never call Object.prototype methods or stringify; use getSentence"), and make test fixtures null-prototype too so tests exercise the production shape.

## Info

### IN-01: The snapshot test's step-3 mutation-guard comment overstates what it guards

**File:** `__tests__/useQuizStore-snapshot.test.ts:5-6,64-73`
**Issue:** The header says step 3 "goes red if the store ever reads content from the source cache instead of its startQuiz snapshot". `selectAnswer` and `advance` never call `resolveVerbs`, so the only way step 3 can fail is if those two actions themselves write to `verbs`, `sentences`, `source` or `session`. The test's real value is in steps 2 and 4: the actual `refreshInBackground` carries `sentences`, and the next `startQuiz` picks them up. That part is genuine.
**Fix:** Reword the comment to "step 3 goes red if selectAnswer/advance touch the content snapshot". Alternatively, add a store subscription that resolves the source mid-quiz, if such a path is ever introduced.

### IN-02: Test sample slots still violate the join spacing convention (carried from prior IN-02)

**File:** `__tests__/dataset-source.test.ts:10`, `__tests__/dataset-remote.test.ts:12,281`, `__tests__/useQuizStore.test.ts:18`
**Issue:** `{ before: "Eu", after: "água." }` composes to `"Eubeboágua."`. This is harmless for plumbing tests, but these are likely to be copied into Phase 41 compose and blank tests.
**Fix:** Use `"Eu "` / `" água."`, as `sentences-schema.test.ts` and `useQuizStore-snapshot.test.ts` already do.

### IN-03: `Sentences` envelope is still undocumented as hand-written, with a type-only import cycle (carried from prior IN-04)

**File:** `src/sentences/types.ts:3,7-10`, `src/sentences/schema.ts:3`
**Issue:** This is unchanged from the prior review. It now matters more because the hand-written type is exactly where the null-prototype runtime shape from WR-01 goes undocumented.
**Fix:** Add a comment explaining why the envelope is not `z.infer` (it is parsed manually, per slot), together with the runtime-shape note from WR-01.

### IN-04: `checkSentencesParity` name no longer matches what it checks

**File:** `scripts/preflight.ts:113,204`
**Issue:** The label was corrected to full-payload parity, but the function is still named `checkSentencesParity`, and `SENTENCES_FIXTURE_PATH` (`:18`) points at the whole v1.2 content fixture. Also, when the `verbs[]` arrays differ in length, the message does not name a first differing index (`:161`).
**Fix:** Rename to `checkContentFixtureParity` / `CONTENT_FIXTURE_PATH`. For a length mismatch, append `; verbs[] length live N vs fixture M`.

---

_Reviewed: 2026-11-08T10:28:45Z_
_Reviewer: Claude (gsd-code-reviewer)_
_Depth: standard_
