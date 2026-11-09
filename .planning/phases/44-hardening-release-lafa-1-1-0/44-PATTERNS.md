# Phase 44: Hardening & Release (Lafa 1.1.0) - Pattern Map

**Mapped:** 2026-11-09
**Files analyzed:** 13 (docs/metadata/config; no app code)
**Analogs found:** 13 / 13

All "code" here is document structure. The executor must replicate headings, table columns and line formats below. No secrets (Apple ID, tester email, UDID, keys) in any evidence or log file.

## File Classification

| New/Modified File | Role | Data Flow | Closest Analog | Match Quality |
|---|---|---|---|---|
| `.planning/phases/44-.../44-EVIDENCE.md` (new) | evidence doc | manual record | `.planning/milestones/v1.1-phases/37-1-0-1-build-testflight-device-verification/37-EVIDENCE.md` | exact |
| `store/submission-log.md` (append `# Lafa v1.1.0`) | audit log | manual record | same file, `# Lafa v1.0.1` section (lines 139-222) | exact |
| `store/metadata/description.md` ("How it works" only) | store copy | static | itself (lines 5-10) | exact |
| `store/metadata/whats-new.txt` | store copy | static | itself (1 line, no trailing newline) | exact |
| `store/metadata/review-notes.md` | store copy | static | itself (lines 1-3 device line; add 1 paragraph) | exact |
| `store/screenshots/README.md` | doc/contract | static | itself (lines 54-63 table, 114-137 record) | exact |
| `store/screenshots/02-quiz-locked.png` (retake), `04-quiz-blank.png` (new) | asset | capture | existing `01/02/03` PNGs + README capture contract | exact |
| `app.json` | config | static | itself (`expo.version`) | exact |
| `package.json`, `package-lock.json` | config | static | themselves | exact |
| `../portuguese-verb-backend/docs/mobile-handoff.md` | cross-repo doc | append-only | `**Status ... (mobile):**` lines at lines 146/148/152, commit `91c9b51` | exact |
| `.planning/phases/43-fill-in-the-blank-ui/43-HUMAN-UAT.md` (close items 1-4 by reference) | UAT doc | status update | itself | exact |

## Pattern Assignments

### `44-EVIDENCE.md` (evidence, manual record)

**Analog:** `37-EVIDENCE.md`. Replicate this heading order exactly, renaming for Lafa 1.1.0 and extending checks:

```markdown
# Phase 44 Evidence — Lafa 1.1.0

This document records the build, TestFlight install, device/simulator verification and backend handoff for Lafa 1.1.0. It must contain no Apple ID, tester email, device UDID, credentials or API keys.

## Pre-build gates

Gate commit SHA: `<sha>`
Gate time (UTC): <ISO Z>

| Gate | Command | Result |
|------|---------|--------|
| typecheck | `npm run typecheck` | exit 0, tsc clean |
| lint | `npm run lint` | exit 0, 0 warnings |
| test | `npm test` | exit 0, 33 suites / 510 tests passed (baseline 33 / 510) |
| validate-brand | `npm run validate-brand` | 40/40 |
| expo config | `npx expo config --type public --json` | version 1.1.0, ios.bundleIdentifier com.avram.aruh.lafa |
| Oregon grep | `grep -rn "portuguese-verb-api.onrender.com" src app scripts app.json eas.json` | exit 1, no matches |
| preflight | `npm run preflight` (https://portuguese-verb-api-fra.onrender.com) | exit 0, 5/5 passed: /health ..., /content/verbs 200 Nms, sentences parity "50 sentence verbs / 1200 slots match fixture; N B decoded in Nms", /feedback 201 ..., /product-feedback 201 ... |
```

Then:

```markdown
## REL-01 — EAS production build

| Field | Value |
|-------|-------|
| EAS build id | `<uuid>` |
| Build number (appBuildVersion) | N |
| Version | 1.1.0 |
| Profile | production |
| Status | FINISHED |
| gitCommitHash | `<40-char>` |
| createdAt (UTC) | ... |
| completedAt (UTC) | ... |
| Build page | https://expo.dev/accounts/avram.aruh/projects/portuguese-verb-mobile/builds/<id> |

Provenance: the gate SHA is `<sha>`; the build commit `<sha>` differs from it only by `.planning/` commits (`git diff --stat <gate> HEAD -- . ':!.planning'` is empty). Build started without `--auto-submit`.

## REL-02 — TestFlight install

| Field | Value |
|-------|-------|
| Submitted EAS build id | `<id>` (equals REL-01) |
| `eas submit` outcome | Succeeded |
| App Store Connect status (verbatim) | "..." |
| ASC status observed | date |
| Install date | date |
| TestFlight on device shows | 1.1.0 (N) |
| Device | iPhone 14 Pro, iOS 27.0.1 |
```

Per-check sections follow the 37 pattern: `## <ID> — <title>`, a `Build: 1.1.0 (N), device: ..., iOS ..., date: ...` line, bullet observations with local WEST time and UTC in brackets, `**Verdict:** PASS|FAIL|DOCUMENTED`. Add these 44 sections (D-09 wants one row/result per check with device or simulator, iOS version, build number, result, timestamp):
- Online 5+5 mix, example panel on both question types (14 Pro)
- Offline fallback (cold launch in airplane mode; pill, standard-only, no panel, Results works). Mirror 37 E2E-04 wording: record first-attempt problems and "clean retest".
- 201 Report a problem from a blank question (closes 43 UAT 4). Mirror 37 E2E-02 ("Success state shown (only appears on HTTP 201)"). Do not claim row-level `appVersion` proof; cite `expo config` (Research open question 2).
- Results and share unchanged
- VoiceOver (closes 43 UAT 1-2): record pt-PT voice, en voice, "blank" intelligibility, installed voices
- Smallest size, simulator-only coverage: iPhone SE 3rd gen, iOS 26.5, Release build, `git rev-parse HEAD` next to EAS gitCommitHash, largest Dynamic Type, verb/tense/subject seen (closes 43 UAT 3). Label "simulator coverage, not TestFlight".
- Fresh payload measurement (preflight output verbatim, decoded vs wire note)
- HAND-line 1 section, same table as 37:

```markdown
## HAND-01 — Backend handoff status line

| Field | Value |
|-------|-------|
| Backend repo | `portuguese-verb-backend` (branch main) |
| Backend commit | `<hash>` |
| Commit date | date |
| File | `docs/mobile-handoff.md` (single-file commit; also bumps `last_updated` to "date") |

Status line appended to the 2026-11-07 entry, quoted exactly:

> **Status ...**

Committed locally in portuguese-verb-backend; not pushed by this plan.
```

End with:

```markdown
## Phase 44 result

| Requirement | Verdict | Section |
|-------------|---------|---------|
| REL-01 | PASS | ... |
```

Add a closure map table for `43-HUMAN-UAT.md` items 1-4 -> evidence section names.

---

### `store/submission-log.md` (append `# Lafa v1.1.0`)

**Analog:** `# Lafa v1.0.1` section, lines 139-222. Append at end of file. Reproduce this heading list and table formats:

```markdown
# Lafa v1.1.0

## Pre-entry local verification

- Checked: <ISO Z>
- `store/metadata/whats-new.txt`: N characters (limit 4000), text: "<verbatim>"
- `store/metadata/review-notes.md`: device line updated per D-04 (...). `grep -c "portuguese-verb-api-fra.onrender.com"` = N; `grep -c "portuguese-verb-api.onrender.com"` = 0.
- Screenshots: `sips -g pixelWidth -g pixelHeight -g hasAlpha` results, all 1320x2868, hasAlpha no
- `npm run preflight` (Frankfurt host): 5/5 checks passed, exit 0
  - PASS /health -> 200 in Nms
  - PASS /content/verbs -> 200 in Nms
  - ...

## Build

| Item | Value |
|------|-------|
| Version | 1.1.0 |
| Build number | N |
| EAS build id | `<id>` |
| ASC build status before submission | "..." (44-EVIDENCE.md REL-02) |

## Fields entered (1.1.0)

| Field | Value |
|-------|-------|
| What's New | "<verbatim>" (matches `store/metadata/whats-new.txt`, pasted unchanged) |
| Description | "How it works" section rewritten (D-01); other sections unchanged |
| Screenshots (6.9-inch) | `01-setup.png`, `02-quiz-locked.png` (retaken), `03-results.png`, `04-quiz-blank.png` (new), order entered: ... |
| App Review Notes | Full text of `store/metadata/review-notes.md` (device line + v1.2 paragraph), pasted BEFORE Add for Review |
| Attached build | 1.1.0 (N), EAS build id `<id>` |
| Version release | Automatically release this version |
| Phased release | ON (7-day), confirmed after submit |
| Other listing fields | unchanged from 1.0.1 (subtitle, keywords, category, support/privacy URLs, App Privacy, age rating, pricing, App Review contact) |

Blockers at submit: <text or "None">

## Status history

| Status (verbatim) | Observed (UTC) | Observed (local) | Note |
|-------------------|----------------|------------------|------|
| "Prepare for Submission" | ... | ... | ... |
| "Waiting for Review" | ... | ... | ... |
| "In Review" | not observed | not observed | ... |
| "Ready for Distribution" | ... | ... | ... |

## Live

Live date: ...

Release: automatic, phased release ON (<observed ASC phased string verbatim>, e.g. day N of 7).

Apple messages during review: none | <verbatim>

Public App Store lookup (checked <ISO Z>, `itunes.apple.com/lookup?bundleId=com.avram.aruh.lafa`):

| Storefront | version | currentVersionReleaseDate |
|------------|---------|---------------------------|
| US (default) | 1.1.0 | ... |
| pt | 1.1.0 | ... |

## Backend handoff (HAND-02)

| Item | Value |
|------|-------|
| Backend repo | `portuguese-verb-backend` (branch main) |
| Backend commit | `<hash>` |
| Commit date | ... |
| File | `docs/mobile-handoff.md` (single-file commit, bumps last_updated) |

> **Status ...** (line 1, quoted)
**Status ...** (line 2, quoted)

Committed locally in portuguese-verb-backend; not pushed by this plan.

## v1.1.0 result

| Requirement | Verdict | Section |
|-------------|---------|---------|
| REL-03 | PASS | "Fields entered (1.1.0)", "Status history" |
| REL-04 | PASS | "Live", "Backend handoff (HAND-02)" |
```

Rules from 1.0.1 to apply: mark unobserved transitions "not observed" (never guess); record both UTC and local (WEST); in ASC click Save before "Add for Review"; paste review notes/What's New/screenshots/release option before submitting; explicitly turn phased release ON (it defaulted unchecked in 1.0.1). 1.0.1 used "~" prefix on approximate times.

---

### `store/metadata/description.md` (modify "How it works" only)

**Current text to replace** (lines 5-10, keep the `## How it works` heading and the blank line before `## What is covered`):

```markdown
## How it works

Pick one or more tenses and a verb mode, then start a 10-question
multiple-choice quiz. Each question shows a verb, a subject pronoun, and
four possible conjugations. After you answer, an explanation for that
answer appears before you move on. At the end you see your score.
```

Style: plain prose, hard-wrapped at ~72 columns, no list markers. New text must mention fill-in-the-blank questions and the example sentence with English translation after each answer. Leave lines 12-32 untouched ("Roughly 50", "works without a connection" stay).

### `store/metadata/whats-new.txt`

Single line, no heading, **no trailing newline** in the current file. 1.0.1 example: `Faster, more reliable loading of quiz content. Small stability improvements.` Benefit-framed, no backend mention (D-03). Count chars with `wc -m` (limit 4000) and quote verbatim in the log.

### `store/metadata/review-notes.md`

Two edits only.
1. Lines 1-3 device line, keep the shape:

```
Devices/OS tested before submission: iPhone 14 Pro (iOS 27.0.1), running the
1.0.1 build submitted here. Screenshots were additionally captured on the iOS
Simulator (iPhone 17 Pro Max).
```
Update to 1.1.0 and build number; add the iPhone SE (3rd gen) simulator (iOS 26.5) smallest-size check, labeled as simulator.
2. Add one short paragraph (prose, same wrapped style, blank-line separated), placed after "How to exercise the full app..." paragraph (lines 23-26): some of the 10 questions are fill-in-the-blank, answers show an example sentence with translation, sentences need the network, offline falls back to the standard quiz with no sentences. Everything else unchanged, including "exactly three outbound calls" (still true).

### `store/screenshots/README.md` + PNGs

Amend the "Required files and states" table (lines 56-63) to four rows, in this format:

```markdown
| Filename | State to capture |
|----------|-------------------|
| `01-setup.png` | ... |
| `02-quiz-locked.png` | A standard question answered, showing the verdict and the example panel (remote content). |
| `03-results.png` | ... |
| `04-quiz-blank.png` | An UNANSWERED fill-in-the-blank question showing heading, the blank and the hint line. |
```

Change the sentence "exactly these three per D-11" to four. Append a new `## Verified capture record` entry (v1.1.0 date) in the existing table format:

```markdown
| File | Simulator device | pixelWidth | pixelHeight | hasAlpha | Alpha remediation applied? |
|------|-------------------|------------|-------------|----------|------------------------------|
| `04-quiz-blank.png` | iPhone 17 Pro Max | 1320 | 2868 | no | No (captured with `xcrun simctl io booted screenshot`) |
```

plus a "States captured:" paragraph. Capture contract to copy: `npm run validate-brand` first; `npx expo prebuild --clean --platform ios` then `npx expo run:ios --device "iPhone 17 Pro Max"` (add `--configuration Release`); `xcrun simctl io booted screenshot store/screenshots/<name>.png`; verify with `sips -g pixelWidth -g pixelHeight -g hasAlpha`; if alpha, only `sharp().removeAlpha()`; no captions or frames; never resize. Note the 1.0.0 record says Cmd+S adds alpha; `simctl io` does not.

---

### `app.json`, `package.json`, `package-lock.json` (config, version bump)

Fields (verified by Research): `app.json` `expo.version` 1.0.1 -> 1.1.0; `package.json` line 4 `version` 1.0.0 -> 1.1.0; `package-lock.json` line 3 root `version` and line 9 `packages[""].version` 1.0.0 -> 1.1.0. Use `npm version 1.1.0 --no-git-tag-version`, then hand-edit `app.json`. Do NOT touch `expo.slug`, `ios.buildNumber`, `name`, `eas.json`. Verify `git diff --stat` lists only these three files. Commit message style from Research: `chore(44): bump version to 1.1.0`.

---

### `../portuguese-verb-backend/docs/mobile-handoff.md` (append-only status lines)

**Analog:** the `**Status ... (mobile):**` lines under the 2026-10-09 entry (lines 146-152) and commit `91c9b51` ("docs(mobile-handoff): Lafa 1.0.1 live on App Store, Oregon deletion gate (mobile Phase 38 HAND-02)", 1 file changed, 3 insertions, 1 deletion).

Placement: under the `## 2026-11-07 — full sentences dataset (v1.2 Phase 35)` entry, after its last "### Live verification" bullet (the `- **Payload:** identity 260654 B, gzip 35713 B, br 39195 B; ...` line) and before `## 2026-11-05 — sentences pilot (v1.2 Phase 33)`. No new section, no new heading.

Line format (one paragraph per line, blank line between status lines as in lines 146-148):

```
**Status 2026-11-DD (mobile):** Lafa 1.1.0 (build N, EAS build <id>) is verified on TestFlight (iPhone 14 Pro, iOS 27.0.1; ...). Join `before + verbs[verb].conjugations[tense][subject] + after` consumed as documented; missing slot = ineligible. Authoring cues relied on: explicit subject and time cues, no sentence-initial blanks, no repeated form, NFC. Fresh payload: /content/verbs 200 in N ms (budget 15,000 ms), N B decoded (backend figures: identity 260654 / gzip 35713 / br 39195 B; Phase 40 record 546 ms).

**Status 2026-11-DD (mobile):** Lafa 1.1.0 (build N) is live on the App Store (Ready for Distribution <date>, released automatically, phased release <state>).
```

Commit diff pattern from `91c9b51`: front matter `last_updated: "2026-11-07"` -> `"<commit date>"` on line 4, plus the added status lines, one file only. Each commit: `git -C ../portuguese-verb-backend add docs/mobile-handoff.md && git -C ../portuguese-verb-backend commit -m "docs(mobile-handoff): ... (mobile Phase 44 HAND-0N)"` ending with the Co-Authored-By line from the session attribution reminder. Never `git push`. Verify clean tree first (`git status`), and `status -sb` shows ahead afterwards. Distinguish decoded size (what Node fetch reports) from wire size (br 39195 B).

---

### `43-HUMAN-UAT.md` (update on closure)

Front matter keys (`status`, `updated`), then `### N. <title>` blocks with `expected:` and `result: [pending]`, plus `## Summary` counters (`total/passed/issues/pending/skipped/blocked`). Replace each `result: [pending]` with `result: pass (44-EVIDENCE.md, <section>)` (or documented limitation) and update the summary counts.

## Shared Patterns

### Verbatim and timestamps
**Source:** 37-EVIDENCE.md, submission-log v1.0.1 status table. Every ASC string in double quotes exactly as seen; times in UTC (`Z`) plus local WEST; "not observed" over guessing.

### Secret hygiene
**Apply to:** 44-EVIDENCE.md, submission-log.md, review-notes.md. Header sentence "must contain no Apple ID, tester email, UDID, credentials or API keys". Grep before commit. Note: `review-notes.md` and the log's existing "App Review Contact" row already contain the contact email aruhicen@gmail.com, which is the established exception for the contact field only.

### Node pin
`export PATH=$HOME/.nvm/versions/node/v22.23.2/bin:$PATH` before gates, preflight, and builds (default shell is Node 25).

### Build commands (Research Code Examples)
```bash
eas build --platform ios --profile production --non-interactive   # no --auto-submit
eas build:list --platform ios --limit 1 --json --non-interactive
eas submit --platform ios --profile production --id <BUILD_ID> --non-interactive
```
Commit the version bump before `eas build`.

## No Analog Found

None. New items with only a partial analog:

| File / item | Reason |
|---|---|
| `store/screenshots/04-quiz-blank.png` | New shot; follows the README contract for 01-03 but has no existing blank-question capture |
| Phased-release rows in the log | 1.0.1 recorded phased release OFF; the ON state and its ASC strings (e.g. "Day N of 7") have no precedent. Record whatever string is observed |
| iPhone SE simulator section in the evidence | 37 had only the physical device; use the 37 E2E per-check shape and label it simulator coverage |

## Metadata

**Analog search scope:** `.planning/milestones/v1.1-phases/37-*`, `store/`, `../portuguese-verb-backend/docs/mobile-handoff.md` and its git history, `.planning/phases/43-*/43-HUMAN-UAT.md`
**Files scanned:** ~10 read in full
**Pattern extraction date:** 2026-11-09
