# App Store Screenshots — Capture Checklist

This directory holds the App Store Connect screenshot set for the 6.9-inch
iPhone bucket. Style is **plain iOS Simulator captures only** (D-10): no
captions, no text overlays, no device frame overlays, no Fastlane `frameit`,
no marketing background, no editing beyond the alpha-remediation step below.

## Required bucket

| Property | Expected value |
|----------|-----------------|
| Bucket | 6.9-inch iPhone, portrait |
| Dimensions | **1320 x 2868 pixels** (exact) |
| Alpha channel | **Must be absent** |
| Format | PNG |

The dimension is the contract, not the device name — any 6.9-inch simulator
that captures at exactly 1320x2868 satisfies this checklist. As of this
writing, iPhone 16 Pro Max is the reference device.

## Simulator device

`iPhone 16 Pro Max` (or another 6.9-inch device that captures at exactly
1320x2868).

## Build command

Build and install a real native build (not Expo Go) from a local native
`ios/` project (gitignored, not checked in), so the shipped branding is what
gets photographed. Always regenerate `ios/` with `prebuild --clean` first:
`npx expo run:ios` only runs prebuild when `ios/` is missing, and an existing
`ios/` folder is built as-is — it will not pick up icon, splash, or `app.json`
changes made since it was generated.

```bash
npx expo prebuild --clean --platform ios
npx expo run:ios --device "iPhone 16 Pro Max"
```

## Pre-capture gate

Run this and require exit 0 **before** capturing anything. If it fails, stop
— the screenshots would photograph a regression:

```bash
npm run validate-brand
```

`validate-brand` checks the source assets (`assets/images/*`) and `app.json`
only — it does not inspect the native `ios/` project. It is only meaningful
for the screenshots if the build above was made after a
`npx expo prebuild --clean`.

## Required files and states

| Filename | State to capture |
|----------|-------------------|
| `01-setup.png` | Setup screen with the branded homepage lockup visible and at least two tenses selected, so the picker reads as interactive rather than empty. |
| `02-quiz-locked.png` | A standard question answered, showing the verdict and the example panel (Portuguese sentence and English translation, remote content). |
| `03-results.png` | The Results screen showing a completed score. |
| `04-quiz-blank.png` | An UNANSWERED fill-in-the-blank question showing the heading, the sentence with the blank and the hint line (remote content). |

No other states, filenames, or shots (e.g. no separate Explanation-panel
shot) — exactly these four (Phase 44 D-02; previously three per D-11).

## Capture command (per shot)

```bash
xcrun simctl io booted screenshot store/screenshots/<name>.png
```

## Verification command (per shot)

```bash
sips -g pixelWidth -g pixelHeight -g hasAlpha store/screenshots/<name>.png
```

Expected output values:

```
pixelWidth: 1320
pixelHeight: 2868
hasAlpha: no
```

## Alpha remediation

If `hasAlpha: no` is **not** reported, re-save the PNG through `sharp`'s
`removeAlpha()` (the same library `scripts/validate-brand.ts` already uses)
and re-run the verification command rather than uploading as-is. Do not crop,
resize, or recolor — removing the alpha channel is the only permitted
transformation, and the pixel dimensions must remain 1320x2868 afterward.

## Explicit exclusions (D-10)

- No captions or text overlays
- No device frame overlays
- No Fastlane / `frameit`
- No marketing background
- No editing beyond the alpha remediation step above

## Capture hygiene

- The status bar should look clean (no low-battery, no debug overlays).
- The React Native dev overlay/inspector must not be visible in any shot.
- If a captured file is not 1320x2868, the wrong simulator was used —
  recapture on a 6.9-inch device rather than resizing (resizing violates the
  no-editing rule and degrades quality).

## Usage

These files are uploaded by hand into App Store Connect's 6.9-inch bucket in
plan 35-07. The set must be recaptured if any screen's visuals change.

## Verified capture record

Captured 2026-08-17. `npm run validate-brand` passed 21/21 before capture.
`iPhone 16 Pro Max` was not available as a simulator runtime on the capture
machine, so `iPhone 17 Pro Max` was used instead — its capture resolution
was verified as exactly 1320x2868 before use, satisfying "the dimension is
the contract, not the device name" above. Captures were taken with the
Simulator app's own screenshot feature (Cmd+S / hardware menu) rather than
`xcrun simctl io booted screenshot`; both write an identical PNG, but the
Simulator app's own tool adds an alpha channel that `xcrun simctl io ...
screenshot` does not — all three files required the alpha-remediation step
below as a result.

| File | Simulator device | pixelWidth | pixelHeight | hasAlpha | Alpha remediation applied? |
|------|-------------------|------------|-------------|----------|------------------------------|
| `01-setup.png` | iPhone 17 Pro Max | 1320 | 2868 | no | Yes — re-saved via `sharp`'s `removeAlpha()` |
| `02-quiz-locked.png` | iPhone 17 Pro Max | 1320 | 2868 | no | Yes — re-saved via `sharp`'s `removeAlpha()` |
| `03-results.png` | iPhone 17 Pro Max | 1320 | 2868 | no | Yes — re-saved via `sharp`'s `removeAlpha()` |

States captured: `01-setup.png` — Setup screen with "Completed past" and
"Imperfect past" tenses selected, Mixed verb mode, Start Quiz enabled.
`02-quiz-locked.png` — quiz question 1/10, a locked-in incorrect answer
(red) with the correct answer highlighted (green) and the explanation
panel visible. `03-results.png` — Results screen showing a 9/10 score.

## Verified capture record: v1.1.0 (Phase 44)

Captured 2026-11-12. `npm run validate-brand` passed 40/40 before capture.
Device: `iPhone 17 Pro Max`. Build: Release build of commit `d67a792`
(Lafa 1.1.0 build 10; no app code changed between it and the capture HEAD
`69626c9`), after `npx expo prebuild --clean --platform ios`. Captured with
`xcrun simctl io booted screenshot`. Status bar override used: yes
(9:41, charged 100, 4 cellular bars, 3 wifi bars), cleared afterwards.
`xcrun simctl io` produced files with an alpha channel here, so alpha was
removed with `sharp`'s `removeAlpha()` only (no resize).

| File | Simulator device | pixelWidth | pixelHeight | hasAlpha | Alpha remediation applied? |
|------|-------------------|------------|-------------|----------|------------------------------|
| `02-quiz-locked.png` (retaken) | iPhone 17 Pro Max | 1320 | 2868 | no | Yes: re-saved via `sharp`'s `removeAlpha()` |
| `04-quiz-blank.png` (new) | iPhone 17 Pro Max | 1320 | 2868 | no | Yes: re-saved via `sharp`'s `removeAlpha()` |

`01-setup.png` and `03-results.png` are unchanged from 2026-08-17.

States captured (descriptions by the orchestrator from viewing the captured
images; the developer drove the simulator and signalled each capture):
`02-quiz-locked.png`: standard multiple-choice, trabalhar, Present, ele/ela,
answered correctly ("trabalha"), "Correct!" verdict and Example panel
("A professora trabalha na escola de momento." / "These days, the teacher
works at the school."), no "Using saved content" pill.
`04-quiz-blank.png`: unanswered fill-in-the-blank, ver, Present, eles/elas,
heading "Complete the sentence", sentence "Os meus amigos ______ filmes no
cinema de momento.", hint line "ver (to see) · Present · eles/elas", Next
disabled, no pill.
