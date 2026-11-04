# Technology Stack: v1.2 Example Sentences + Fill-in-the-Blank

**Project:** Lafa (mobile)
**Researched:** 2026-11-04
**Mode:** Subsequent milestone, delta only
**Verdict:** NO new dependencies. Zero `npm install`. Zero new Expo config plugins. No native rebuild required (pure JS/TS change; OTA-compatible).
**Confidence:** MEDIUM-HIGH. The RN Text/accessibility behaviors below are long-stable React Native core APIs (from training knowledge plus the repo's installed RN 0.86.2). They were not re-verified against RN 0.86 docs in this session, so treat the VoiceOver specifics as needing a device check (see Verification).

## Recommended Stack Additions

### Libraries: none

| Need | Use (already present) | Why no addition |
|------|----------------------|-----------------|
| Highlight conjugated form inside sentence | Nested `<Text>` from `react-native` | Nested Text is core RN; renders inline, inherits parent style, wraps naturally. Bold + underline per span via style. |
| Parse optional `sentences` block | `zod` ^4.4.3 | Same pattern as `LearningContentSchema.safeParse` in `src/dataset/remote.ts`. |
| Session snapshot | `zustand` ^5.0.14 | Add `sentences` next to `verbs`/`learning`/`source` in `useQuizStore`. |
| Mixed question types / randomization | Existing injected `random` + `shuffle` in `src/quiz/random.ts` | No lib; pure functions, tested with Jest. |
| Tests | `jest-expo` ~57.0.2 | Business logic stays framework-free; no testing-library (project convention). |
| Accent/Unicode | Hermes + RN native text | Native; nothing needed. |

### Integration points (where code changes land)

| Area | File | Change |
|------|------|--------|
| Schema | new `src/sentences/schema.ts`, `types.ts` | `SentencesContentSchema` (`version: z.literal(1)`, nested `z.record` of verb -> tense -> subject -> `{before, after, translation}`). Mirror `src/learning/` split. |
| Remote parse | `src/dataset/remote.ts` | `SentencesContentSchema.safeParse(payload.sentences)` -> `undefined` on failure (never fails the dataset). |
| Source | `src/dataset/source.ts` | Carry `sentences` in `ResolvedVerbs`; local fallback returns `undefined`. |
| Store | `src/store/useQuizStore.ts` | Snapshot `sentences` at `startQuiz`. |
| Engine | `src/quiz/engine.ts`, `types.ts` | Add `kind: "standard" \| "fill_in_the_blank"` (string-literal union, no enum). Only build blank questions for triples with a sentence; 5+5 split falls back to 10 standard if too few sentences. |
| Selector | new `src/sentences/select.ts` | Pure `selectSentence(sentences, verb, tense, subject)` returning `{before, form, after, translation} \| undefined`, like `selectExplanation`. |
| UI | new `src/components/SentencePanel.tsx` (or extend `ExplanationPanel`) | Nested Text rendering; use tokens only. |

## Technical Findings (the four requested checks)

### 1. Nested `<Text>` highlighting (HIGH for the API, MEDIUM for specifics)
- Pattern: one outer `<Text>` containing `{before}<Text style={styles.form}>{form}</Text>{after}`. Inner Text inherits font/size/color from outer, so wrapping and baseline are correct.
- Do not rely on color alone: use `fontWeight: "700"` plus `textDecorationLine: "underline"` on the highlighted span (both supported on nested Text on iOS). Color change from `colors.*` is optional reinforcement.
- Keep `before`/`after` whitespace exactly as the backend sent it (leading/trailing spaces are significant for concatenation). Do NOT `.trim()` them. Render as adjacent children, not with a template literal containing extra spaces.
- Do not split into `<View>` per segment; that breaks line wrapping.
- React Compiler is on: no ref reads during render; this pattern is pure so no concern.
- Add new typography presets to `src/theme/tokens.ts` (and update `src/theme/tokens.test.ts` deliberately) rather than inline sizes.

### 2. Dynamic Type (HIGH that it is default-on)
- RN `Text` honors iOS Dynamic Type by default (`allowFontScaling` defaults to `true`). The existing app has no overrides (grep found no `allowFontScaling`/`maxFontSizeMultiplier` use), so new Text scales automatically.
- Recommendation: leave scaling ON for sentence and translation text. For fixed-height containers (choice buttons, panel), use `minHeight` and let content grow; never fixed `height`.
- Optionally set `maxFontSizeMultiplier` (e.g. 1.6-2.0) on the choice buttons and header chrome only, to protect layout at the largest accessibility sizes; do NOT cap the sentence itself. Wrap the quiz screen content in the existing scroll behavior so a long sentence plus panel plus Continue remains reachable (verify quiz.tsx is scrollable; if not, this is a required layout change).
- Blank affordance: render the blank as a fixed run of underscores or an underlined span of `"   "` (em spaces) inside nested Text so it scales with font size; avoid a fixed-width `View`.

### 3. VoiceOver for blanks (MEDIUM; needs device verification)
- Underscores are read as "underscore underscore..." or silently skipped by VoiceOver, so a visual blank is not announced as a blank by default.
- Recommendation: set `accessibilityLabel` on the outer sentence Text composing a spoken form, e.g. `before + " blank " + after` (not including the answer). Because an `accessibilityLabel` on a parent Text overrides children, this also hides the raw underscores. Use the words "blank" (English UI) consistently.
- After answering, the label should switch to the full sentence with the correct form (so VoiceOver users hear the highlight's content; emphasis cannot be conveyed by bold, so optionally prefix the form: "correct form: <form>" in the label for the post-answer panel).
- Choice buttons: keep `accessibilityRole="button"` and `accessibilityLabel` as the option text; add `accessibilityState={{ selected }}`/`disabled` after lock. The repo has only 1 accessibilityLabel today (conventions call for adding them on new Pressables), so this is new but cheap.
- When the example-sentence panel appears after answering, announce it: either `AccessibilityInfo.announceForAccessibility(...)` (from `react-native`, no dependency) or set focus with `AccessibilityInfo.setAccessibilityFocus` on the panel. Pick one; announcement is simpler and avoids focus jumps. Must not steal focus from the Continue button permanently.
- Translation is English; set `accessibilityLanguage="en"` on that Text if supported on iOS (`accessibilityLanguage` prop exists on RN iOS), and `accessibilityLanguage="pt-PT"` on the Portuguese sentence so VoiceOver switches voices. LOW-MEDIUM confidence on exact prop behavior; verify on device, because a wrong pt voice is the most likely real-world a11y defect.

### 4. Unicode and accents (HIGH)
- Hermes + iOS native text render NFC/NFD Portuguese diacritics (a-acute, c-cedilla, a-tilde, o-circumflex, etc.) correctly with the system font. No font or polyfill required.
- Comparison risk (not rendering): the answer match is by string equality against dataset forms. Sentences carry `before + form + after`, so build `form` from the existing `conjugations[tense][subject]`, NOT from any text in the sentence block. This keeps the highlight and correctness locked to one source of truth and avoids NFC/NFD mismatches. Convention already says: do not normalise Unicode.
- Do not use `String.prototype.normalize` anywhere in this feature. Do not use `toLowerCase()` for matching.
- Pronoun/ellipsis edge: some subjects are elided in PT-PT sentences (e.g. "Nos" may be in `before`, or dropped); that is content-side, backend-owned. Do not add client-side pronoun handling.
- Reflexive/hyphenated or clitic forms: form may appear as `conjugations` value containing spaces or hyphens; nested Text handles it; do not split by whitespace.

## Alternatives Considered

| Category | Recommended | Alternative | Why Not |
|----------|-------------|-------------|---------|
| Rich text highlight | Nested `<Text>` | `react-native-render-html`, markdown libs, `@expo/ui` text | Heavy, new dependency, overkill for one highlighted span; nested Text is native and accessible. |
| Blank rendering | Underlined nested Text with em spaces | Fixed-width `View` / `TextInput`-like box | Breaks wrapping and Dynamic Type; a11y harder. |
| Sentence storage | Remote-only, snapshotted | Bundle local sentences | Explicitly DECIDED against; also avoids shipping ~hundreds of hand-authored sentences needing review. |
| Schema | Zod `safeParse`, fail-closed | Throw on bad `sentences` | Would drop the whole dataset to local fallback; existing `learning` precedent says degrade silently. |
| A11y announcements | RN `AccessibilityInfo` | `expo-speech`, `react-native-tts` | Not needed; VoiceOver handles it. Adds permissions/bloat. |
| Animations on panel reveal | None / simple | `react-native-reanimated` (installed, unused) | Not needed; also respect Reduce Motion if ever added. |
| Test rendering | Pure-function tests | `@testing-library/react-native` | Project convention forbids; keep logic in `select.ts`/engine and test those. |

## What NOT to Add

- No `@react-native-async-storage/async-storage` / MMKV: sentences are per-session snapshots, no persistence (still no persistence anywhere).
- No new HTTP client; `fetchRemoteVerbs` already carries the payload. Do not add a second request for sentences: it is a top-level block on the same `GET /content/verbs`.
- No i18n library: the English translation comes from the payload; UI strings stay inline as today.
- No Intl/`Intl.Segmenter`/diacritics-stripping libs.
- Do not remove "unused" template deps (reanimated, expo-symbols, etc.) as part of this milestone; out of scope.
- Do not change `API_BASE_URL`, timeouts, or the `POST /feedback` contract. `ReportFeedbackModal` payload `tense`/`subject` enums are unchanged; blank questions reuse the same (verb, tense, subject) triple, so existing feedback still validates. Note for the roadmap: feedback `message`/payload has no question-type field; do not add one (backend contract is locked, `/events` deferred).

## Installation

```bash
# Nothing to install.
npm run typecheck && npm run lint && npm test
```

## Verification Checklist (cheap, do in phase work)

1. Device check on an iPhone with VoiceOver on: blank announcement, pt-PT vs en voice switch, panel announcement (MEDIUM -> HIGH).
2. Accessibility XXXL Dynamic Type: question, 4 choices, panel, Continue all reachable (scroll) on smallest supported device.
3. Reduce Transparency / Bold Text / Increase Contrast: highlight still distinguishable (bold + underline survive; color alone not relied on).
4. `noUncheckedIndexedAccess`: nested record lookups (`sentences.verbs[verb]?.[tense]?.[subject]`) are all `T | undefined`; use optional chaining and return `undefined`, no `!`.
5. Zod 4: `z.record(z.enum(TENSES...), ...)` with an enum key schema requires all keys unless wrapped with `z.partialRecord`. Use `z.partialRecord(...)` for `Partial<Record<Tense, ...>>` and `Partial<Record<Subject, ...>>` (Zod 4 behavior, from training knowledge; confirm with a quick unit test against the installed 4.4.3). Using plain `z.record(z.string(), ...)` for the verb key is fine.

## Sources

- Repo: `package.json`, `.planning/codebase/STACK.md`, CONVENTIONS.md, ARCHITECTURE.md (installed versions: expo 57.0.14, RN 0.86.2, React 19.2.3, zod 4.4.3, zustand 5.0.15, jest-expo 57.0.4).
- React Native core docs (Text, nested Text, `allowFontScaling`, `maxFontSizeMultiplier`, Accessibility, `AccessibilityInfo`): reactnative.dev. Not re-fetched this session; training knowledge, MEDIUM.
- Zod 4 `z.partialRecord` semantics: zod.dev. Not re-fetched; LOW-MEDIUM, verify by test.
