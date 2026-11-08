---
phase: 40-sentences-data-plumbing-contract
reviewed: 2026-11-08T00:00:00Z
depth: standard
files_reviewed: 13
files_reviewed_list:
  - src/sentences/types.ts
  - src/sentences/schema.ts
  - src/sentences/lookup.ts
  - src/dataset/remote.ts
  - src/dataset/source.ts
  - src/store/useQuizStore.ts
  - scripts/preflight.ts
  - __tests__/sentences-schema.test.ts
  - __tests__/sentences-lookup.test.ts
  - __tests__/dataset-remote.test.ts
  - __tests__/dataset-source.test.ts
  - __tests__/useQuizStore.test.ts
  - __tests__/contract-fixture-v1.2.test.ts
findings:
  critical: 1
  warning: 3
  info: 4
  total: 8
status: issues_found
---

# Phase 40: Code Review Report

**Reviewed:** 2026-11-08
**Depth:** standard
**Files Reviewed:** 13
**Status:** issues_found

## Summary

I reviewed the `sentences` plumbing against diff base `567de3b`. That covers the tolerant per-slot parser, the remote and source wiring, the store snapshot, the preflight parity check, and the new tests.

The phase's main invariant holds. A bad or missing `sentences` block cannot fail the verb dataset, `learning`, or quiz start: `parseSentences` is wrapped in try/catch, is only reached after `validateDataset` passes, and both remote result sites in `source.ts` carry `sentences`. `tsc --noEmit`, `jest` (26 suites, 342 tests) and `expo lint` all pass.

The main defect is in the T-40-01 prototype-pollution guard. It only covers three keys, and I confirmed with a throwaway Jest probe (since deleted) that a verb key such as `toString` makes the parser write payload data onto shared built-in functions. Several new tests also cannot fail by construction, so they give false assurance.

## Critical Issues

### CR-01: The prototype guard is incomplete: inherited verb keys write payload data onto global built-ins

**File:** `src/sentences/schema.ts:35,42-54`
**Issue:** `out` is a normal `{}` literal, so it inherits from `Object.prototype`. `UNSAFE_KEYS` blocks only `__proto__`, `constructor` and `prototype`. For any other inherited name (`toString`, `valueOf`, `hasOwnProperty`, `isPrototypeOf`, `propertyIsEnumerable`, `toLocaleString`, `__defineGetter__`, `__lookupGetter__`, ...), `out[verb] ??= {}` finds the inherited function and does not assign. The next step, `[tense] ??= {}`, then writes onto that shared function object, and so does the slot write. I ran a probe with `{ version: 1, verbs: { toString: { present_indicative: { eu: slot } } } }`. Afterwards `Object.prototype.toString.present_indicative` was `{ eu: { before, after, translation } }`, `hasOwnProperty.future` was set the same way, and `parseSentences` returned `undefined`. So network input mutates process-wide built-ins and also silently loses the data. Real exploitability is low because it needs a compromised or buggy backend over HTTPS. Still, T-40-01 is a claimed mitigation, it can be bypassed, and the fix is trivial. The existing test (`sentences-schema.test.ts:81`) covers only `__proto__`, so it does not catch this.
**Fix:**
```ts
const out: Sentences["verbs"] = Object.create(null) as Sentences["verbs"];
for (const [verb, tenses] of Object.entries(raw.verbs)) {
  if (UNSAFE_KEYS.has(verb) || !isPlainObject(tenses)) continue;
  for (const tense of TENSES) {
    // ...
    if (!Object.prototype.hasOwnProperty.call(out, verb)) out[verb] = {};
    const byTense = out[verb]!;
    const bySubject = (byTense[tense] ??= {}); // tense is a known literal, safe
    bySubject[subject] = result.data;
  }
}
```
Alternatively, use a `Map` internally and convert it with `Object.fromEntries`. Add `it.each(["toString", "hasOwnProperty", "valueOf"])` cases that assert the built-ins stay unmodified and that the verb is either kept as an own key or dropped deliberately. If you use `Object.create(null)`, check that `toEqual` against plain objects in the tests still passes. Jest's `toEqual` ignores prototypes, so it should.

## Warnings

### WR-01: Tautological tests give false assurance for the join rule and the mid-quiz snapshot

**File:** `__tests__/contract-fixture-v1.2.test.ts:116-118`, `__tests__/useQuizStore.test.ts:300-312`
**Issue:**
- The "join rule holds" test asserts `composeSentence(slot, conj) === slot.before + conj + slot.after`, which reimplements the function under test. It then asserts `toContain(conj)`, which is always true for that concatenation. Neither assertion can fail, and nothing checks the contract property that matters: the conjugated word is never inside the slot.
- The store test "snapshots sentences at startQuiz and ignores a mid-quiz re-point" re-points the `resolveVerbs` mock and then calls `selectAnswer`/`advance`. Neither of those calls ever invokes `resolveVerbs`, so the assertion cannot fail regardless of the implementation. The FETCH-04 tests just above it follow the same pre-existing pattern.

**Fix:** For the join rule, assert a known literal from the fixture, for example `expect(composeSentence(getSentence(parsed,"falar","present_indicative","eu")!, "falo")).toBe("<exact expected sentence>")`. Also assert that `slot.before` does not end with `conj` and `slot.after` does not start with it, for every fixture slot. For the snapshot, either drop the claim or make the test meaningful: call the real `source.ts` (not mocked) so that a background refresh actually lands mid-quiz, then assert the store is unchanged.

### WR-02: A failed InsufficientVerbsError start leaves the previous session's `sentences`, `verbs`, `learning` and `source` in the store

**File:** `src/store/useQuizStore.ts:83-93`
**Issue:** The error branch resets `session`, `filters`, `currentIndex`, `answers` and `lockedChoice`, but not the snapshot fields. After a completed quiz, a Try Again or new setup that hits `InsufficientVerbsError` leaves `status: "error"` and `session: null` while `sentences` (and `verbs`/`learning`/`source`) still describe the old session. The `verbs`/`learning`/`source` part predates this phase. This phase adds another field to that stale snapshot, and Phase 41 will read `sentences` for per-question embedding, so the store can hold a snapshot that belongs to no session.
**Fix:** In the error branch, also set `verbs: [], learning: undefined, sentences: undefined, source: null`. Alternatively, snapshot the freshly resolved values there too: `{ verbs, learning, sentences, source }` are in scope if you hoist the destructure above `generate`. Add a test that runs startQuiz (success, `sentencesA`), then startQuiz (Insufficient), and asserts that `sentences` is not `sentencesA`.

### WR-03: The preflight parity failure message pushes a blind fixture re-pin and is mislabeled as a sentences check

**File:** `scripts/preflight.ts:114,142-156`
**Issue:** The check deep-equals the entire payload (`verbs`, `learning`, `sentences`), as D-05 intends, but it is labeled "sentences parity". When the sentence counts and top-level keys match, every mismatch (a changed conjugation, a `learning` template edit, a `verbs[]` reorder) is reported only as "deep-equal failed — re-copy fixture from backend and update the pin". That message tells the operator to accept the drift without showing which section diverged, so a backend content regression can be absorbed into the pin unexamined.
**Fix:** Compare each top-level key separately and report which one differs, for example `differs: verbs (index 12 "pôr"), learning`. Rename the label to `/content/verbs fixture parity`, or report `sentences` parity separately from full-payload parity. Change the advice to "inspect the diff, then re-copy if the change is intended".

## Info

### IN-01: Sentence verb keys are not NFC-checked, unlike leaves

**File:** `src/sentences/schema.ts:43-54`
**Issue:** Leaves are dropped when they are not NFC, but the verb key is kept as-is. My probe kept an NFD key `"cá"`. Such a key can never match an NFC `Verb.verb` through `getSentence`, so its slots are unreachable but still kept. The outcome is "ineligible", which is acceptable, but it is inconsistent with the stated NFC rule.
**Fix:** `if (UNSAFE_KEYS.has(verb) || !isNfc(verb) || !isPlainObject(tenses)) continue;`

### IN-02: Test sample slots violate the join spacing convention

**File:** `__tests__/dataset-remote.test.ts:12`, `__tests__/dataset-source.test.ts:10`, `__tests__/useQuizStore.test.ts:15,23`
**Issue:** Samples such as `{ before: "Eu", after: "português." }` compose to `"Eufaloportuguês."`. They are harmless now, but they are poor examples to copy into Phase 41 blank or compose tests.
**Fix:** Use `"Eu "` / `" português."`, as `sentences-schema.test.ts` already does.

### IN-03: The preflight fixture path depends on `process.cwd()`

**File:** `scripts/preflight.ts:18-21`
**Issue:** Running `node scripts/preflight.ts` from any directory other than the repo root makes the parity check fail with ENOENT. That failure is reported as a generic "error after Nms", which looks like a network problem.
**Fix:** Check `existsSync(SENTENCES_FIXTURE_PATH)` before the fetch and return a clear "fixture not found — run from repo root" failure.

### IN-04: The `Sentences` envelope is a hand-written interface beside a Zod leaf schema, with a type-only import cycle

**File:** `src/sentences/types.ts:3,7-10`, `src/sentences/schema.ts:3`
**Issue:** `types.ts` imports a type from `schema.ts` and `schema.ts` imports a type from `types.ts`. It is erased at runtime, so it is harmless, but it goes against the "Zod is the single source, `types.ts` derives" layout. The envelope can be hand-written legitimately because it is parsed manually, but a comment should say so.
**Fix:** Add a one-line comment on `Sentences` explaining why it is not `z.infer`, or move `SentenceSlot` into `schema.ts` and re-export the type only from `types.ts`.

---

_Reviewed: 2026-11-08_
_Reviewer: Claude (gsd-code-reviewer)_
_Depth: standard_
