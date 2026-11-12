# Submission Log — Lafa

Multi-version audit trail of every value and status entered or observed in App Store Connect. Newest version last. Must contain no Apple ID, tester email, UDID, credentials or API keys.

# Lafa v1.0.0

Record of every value entered in App Store Connect for version 1.0.0, per plan 35-07. This
log is the audit trail tying the live listing back to the reviewed `store/` artifacts.

## Task 1: Listing metadata, URLs, category, screenshots, build

**Date entered:** 2026-08-17

**Pre-entry local verification (Claude, immediately before handoff):**
- Support URL `https://avramaruh92.github.io/portuguese-verb-mobile/support.html` -> `200`
- Privacy URL `https://avramaruh92.github.io/portuguese-verb-mobile/privacy.html` -> `200`
- `store/metadata/subtitle.txt` -> 25 characters (limit 30)
- `store/metadata/keywords.txt` -> 96 characters (limit 100)
- All three screenshots: `1320x2868`, `hasAlpha: no`

**Fields entered in App Store Connect (Lafa, version 1.0.0):**

| Field | Value entered |
|---|---|
| Subtitle | `European Portuguese verbs` |
| Keywords | `portuguese,european portuguese,verbs,conjugation,conjugator,quiz,grammar,language,practice,a1,a2` |
| Description | Full text of `store/metadata/description.md`, converted to plain text (headings/list markers stripped, line breaks and section order preserved) |
| Primary Category | Education |
| Secondary Category | None (left empty, per D-04) |
| Support URL | `https://avramaruh92.github.io/portuguese-verb-mobile/support.html` |
| Privacy Policy URL | `https://avramaruh92.github.io/portuguese-verb-mobile/privacy.html` |
| App Review Notes | Full text of `store/metadata/review-notes.md` |
| App Review Contact | aruhicen@gmail.com |
| Sign-in required | Not required (toggle off) |
| Screenshots (6.9-inch iPhone bucket) | `01-setup.png`, `02-quiz-locked.png`, `03-results.png`, in that order; no other device bucket used |
| Attached build | Build #6 (v1.0.0, EAS build id `a89da11a-b874-41d8-9184-06a18033b1eb`, per `35-06-SUMMARY.md`) |

**Divergence from `store/metadata/`:** None. The developer reported no Apple-forced
truncation, rejection, or edit to any field — every value above was entered and saved
exactly as it exists in the repo's `store/metadata/` files at entry time.

**Build processing status note:** `35-06-SUMMARY.md` had not yet recorded explicit
confirmation that build #6 finished Apple's server-side processing before this task
started. The developer was able to select and attach build #6 to the 1.0.0 version in App
Store Connect, which is only possible once a build has finished processing (Apple does not
offer a still-processing build for attachment) — this is treated as sufficient indirect
confirmation that processing completed, though no separate explicit "Ready to Submit"
status readout was captured verbatim in this log.

**Confirmation:** The developer confirmed all Task 1 fields (subtitle, keywords,
description, category, support URL, privacy URL, review notes, screenshots, build) were
entered and saved in App Store Connect. "Submit for Review" was NOT clicked.

## App Privacy

**Date entered:** 2026-08-17

**Data Collection screen:** "Yes, we collect data from this app"

**Data type declared:** User Content only. No other Apple data type category checked.

**Discrepancy from `store/privacy/nutrition-label-answers.md` §3 (recorded, not a divergence
in the actual answer — a discrepancy in the *sheet's assumed UI flow*):** the sheet assumed
a single either/or choice between "User Content -> Customer Support" and
"User Content -> Other User Content." The live App Store Connect questionnaire instead
presented **both** sub-type screens in sequence (Customer Support, then Other User Content)
rather than one exclusive choice. For each screen entered:

| Sub-type screen | Purpose selected | Other purposes |
|---|---|---|
| Customer Support | App Functionality | Third-Party Advertising, Developer's Advertising/Marketing, Analytics, Product Personalization, Other Purposes — all left unchecked |
| Other User Content | App Functionality | Same as above — all left unchecked |

**Linked to identity:** "Data Not Linked to You" (no login, no accounts, no device ID, no IP
collected or retained anywhere — consistent with `CLAUDE.md` "Auth Model: None" and the D-13
backend fix recorded in the answer sheet §4).

**Tracking:** "No, we do not use other user content for tracking purposes" (answered on the
final Other User Content tracking screen).

**User-Generated Content / Social Media question:** answered **No** to both parts. Rationale
given: the app's Share button only invokes the native OS share sheet with the user's own
score text — there is no in-app redistribution, feed, or content-discovery surface.

**Developer confirmed:** saved in App Store Connect.

**Follow-up applied:** `store/privacy/nutrition-label-answers.md` §3 was corrected to reflect
that the live UI presents both User Content sub-type screens in sequence (not an either/or) —
see that file's "Correction (live-verified at execution time, plan 35-07)" note.

## Age Rating

Questionnaire completed and saved, walked live question by question per plan instructions
(no shortcuts reported).

**Resulting tier:** **4+** — confirmed by the developer, matching the expected outcome. No
question drove a higher tier; no unusual question was reported.

## Export Compliance

**Result:** No prompt appeared for this version. Apple auto-resolved the export compliance
answer from `expo.ios.infoPlist.ITSAppUsesNonExemptEncryption: false` in `app.json`,
consistent with expectations — no manual "No" answer was required.

**Task 2 status: COMPLETE.** App Privacy, Age Rating (4+), and Export Compliance are all
recorded and confirmed by the developer.

## Submitted for Review

**Confirmed:** the developer clicked "Submit for Review" and Lafa v1.0.0 (build #6, EAS build
id `a89da11a-b874-41d8-9184-06a18033b1eb`) is now submitted to Apple App Review.

**Not explicitly captured:** the exact App Store Connect status string (e.g. "Waiting for
Review" vs "In Review"), the precise submission timestamp, and which release option (manual
release after approval vs automatic release) was chosen were not reported back verbatim by
the developer/coordinator. Recorded here as a minor gap rather than assumed — if this needs
closing out precisely, re-check the version's status page in App Store Connect.

**Two blockers encountered and resolved immediately before the successful submit:**

1. **App Privacy not "Published."** ASC initially blocked submission with: "Before you can
   submit this app for review, an Admin must provide information about the app's privacy
   practices in the App Privacy section." Root cause: the App Privacy questionnaire
   sub-screens (data type, purpose, linkage, tracking — see `## App Privacy` above) had all
   been filled out and saved, but never explicitly "Published" via the separate top-level
   App Information -> App Privacy tab's **Publish** button, which is a distinct action from
   saving the individual questionnaire screens. **Fix:** the developer went back to that tab
   and clicked Publish, which resolved the block.
2. **Pricing not set.** Price was set to **$0.00 (Free)** at the same time — a required
   field that had not yet been addressed by any prior task in this plan.

**Content Rights:** answered **"No, it does not contain, show, or access third-party
content"** — the verb dataset is hand-authored by the project, not third-party or licensed
content.

**Task 3 status: COMPLETE.** Lafa v1.0.0 is submitted for App Review. This is the terminal
action of the v1.0 milestone and of Phase 35.

# Lafa v1.0.1

## Pre-entry local verification

- Checked: 2026-10-11T18:58Z
- `store/metadata/whats-new.txt`: 76 characters (limit 4000), text: "Faster, more reliable loading of quiz content. Small stability improvements."
- `store/metadata/review-notes.md`: device line updated per D-03 (iPhone 14 Pro, iOS 27.0.1). `grep -c "portuguese-verb-api-fra.onrender.com"` = 4; `grep -c "portuguese-verb-api.onrender.com"` = 0.
- `npm run preflight` (Frankfurt host): 4/4 checks passed, exit 0
  - PASS /health -> 200 in 248ms
  - PASS /content/verbs -> 200 in 360ms
  - PASS /feedback -> 201 in 206ms
  - PASS /product-feedback -> 201 in 12316ms

## Build

| Item | Value |
|------|-------|
| Version | 1.0.1 |
| Build number | 8 |
| EAS build id | `c5c481e4-4ebe-49ea-a32a-7ef76ca87563` |
| ASC build status before submission | "Ready to Submit" (37-EVIDENCE.md REL-02) |

## Fields entered (1.0.1)

| Field | Value |
|-------|-------|
| What's New | "Faster, more reliable loading of quiz content. Small stability improvements." (matches `store/metadata/whats-new.txt`, pasted unchanged) |
| App Review Notes | Full text of `store/metadata/review-notes.md` (device line updated per D-03). Entered after submit, while "Waiting for Review", ~2026-10-11T19:10Z; the 1.0.0 notes were still attached at the moment of submit |
| Attached build | 1.0.1 (8), EAS build id `c5c481e4-4ebe-49ea-a32a-7ef76ca87563` |
| Version release | Automatically release this version |
| Phased release | OFF (initially unchecked at submit; developer re-checked at ~2026-10-11T19:10Z and confirmed OFF) |
| Other listing fields | unchanged from 1.0.0 (subtitle, keywords, description, category, support/privacy URLs, screenshots, App Privacy, age rating, pricing, App Review contact) |

Blockers at submit: "Add for Review" was inactive until the developer clicked Save on the version page (no ASC error message shown). No other blockers.


## Status history

| Status (verbatim) | Observed (UTC) | Observed (local) | Note |
|-------------------|----------------|------------------|------|
| "Prepare for Submission" | not noted | not noted (observed shortly before submit) | version ready, before Add for Review |
| "Waiting for Review" | ~2026-10-11T19:05Z | ~20:05 WEST | after Submit for Review |
| "Waiting for Review" | ~2026-10-11T19:10Z | ~20:10 WEST | post-submit: review notes pasted and saved; phased release confirmed OFF |
| "In Review" | not observed | not observed | developer did not see the transition; occurred between ~2026-10-11T19:05Z and 2026-10-12T15:08Z |
| "Ready for Distribution" | 2026-10-12T15:08Z | 2026-10-12 16:08 WEST | per Apple acceptance email; release automatic. No Apple messages during review. |

## Live

Live date: 2026-10-12

Release: automatic (phased release OFF), no manual release click. "Pending Developer Release" did not occur.

No Apple messages during review.

Public App Store lookup (checked 2026-10-13T17:24Z, `itunes.apple.com/lookup?bundleId=com.avram.aruh.lafa`):

| Storefront | version | currentVersionReleaseDate |
|------------|---------|---------------------------|
| US (default) | 1.0.1 | 2026-10-12T15:13:17Z |
| pt | 1.0.1 | 2026-10-12T15:13:17Z |

D-08 interim backend line: not triggered (live before 2026-10-27).

## Backend handoff (HAND-02)

| Item | Value |
|------|-------|
| Backend repo | `portuguese-verb-backend` (branch main) |
| Backend commit | `91c9b51` |
| Commit date | 2026-10-13 |
| File | `docs/mobile-handoff.md` (single-file commit, bumps last_updated) |

> **Status 2026-10-11 (mobile):** Lafa 1.0.1 (build 8, EAS build c5c481e4-4ebe-49ea-a32a-7ef76ca87563) is live on TestFlight with the Frankfurt base URL, installed 2026-10-11 and verified on a real device (content from Frankfurt, both feedback POSTs 201, offline fallback OK). The REGION-05 deletion clock can start. App Store 1.0.0 installs still call the old URL until 1.0.1 is live on the App Store; mobile will append a second status line then.
**Status 2026-10-13 (mobile):** Lafa 1.0.1 (build 8, EAS build c5c481e4-4ebe-49ea-a32a-7ef76ca87563) is live on the App Store with the Frankfurt base URL (Ready for Distribution 2026-10-12, released automatically to all users, phased release off). Recommendation: delete Oregon once 1.0.1 is live AND (~48h of no real Oregon requests OR 2026-10-30), whichever comes first; 1.0.1 is now live, so the backend owns the remaining check (Oregon service logs, excluding its own keep-warm pings) and the deletion clock. Caveat: 1.0.0 installs without auto-update keep calling Oregon until they update, and after deletion they fall back to bundled quiz content while feedback fails gracefully with Retry, as verified offline in mobile Phase 37 E2E-04.

Committed locally in portuguese-verb-backend; not pushed by this plan. Phase 38 closes on this line (D-09); the backend runs the ~48h no-real-requests check and the deletion clock (D-10).

## v1.0.1 result

| Requirement | Verdict | Section |
|-------------|---------|---------|
| REL-03 | PASS | "Fields entered (1.0.1)", "Status history" |
| REL-04 | PASS | "Live" |
| HAND-02 | PASS | "Backend handoff (HAND-02)" |


# Lafa v1.1.0

## Pre-entry local verification

Checked: 2026-11-12T11:45Z

- What's New (`store/metadata/whats-new.txt`): 126 characters (limit 4000). Text: "See every answer in a real Portuguese sentence with an English translation, and practise with new fill-in-the-blank questions."
- Review notes (`store/metadata/review-notes.md`): device line names the iPhone 14 Pro (iOS 27.0.1) running 1.1.0 build 10, and the iPhone SE 3rd generation simulator (iOS 26.5) for smallest size (D-04). `grep -c portuguese-verb-api-fra.onrender.com` = 4; `grep -c portuguese-verb-api.onrender.com` (retired Oregon host) = 0.
- Screenshots (`sips`, 6.9-inch set):

| File | pixelWidth | pixelHeight | hasAlpha |
|------|-----------|-------------|----------|
| `store/screenshots/01-setup.png` | 1320 | 2868 | no |
| `store/screenshots/02-quiz-locked.png` (retaken) | 1320 | 2868 | no |
| `store/screenshots/03-results.png` | 1320 | 2868 | no |
| `store/screenshots/04-quiz-blank.png` (new) | 1320 | 2868 | no |

- Note: the 1320x2868 files above were rejected by ASC for the iPhone slot and replaced on 2026-11-12 by 1206x2622 iPhone 17 Pro recaptures (see Fields entered, deviation 1). The review notes line "Screenshots were captured on ... iPhone 17 Pro Max" was updated to iPhone 17 Pro, and the notes were shortened to 3815 chars.
- Preflight: not rerun; 5/5 checks passed at 2026-11-10T23:34:32Z, see 44-EVIDENCE.md "Fresh payload measurement" (/health 200 in 361ms; /content/verbs 200 in 350ms; 50 sentence verbs / 1200 slots match fixture; /feedback 201 in 105ms; /product-feedback 201 in 83ms).
- Evidence preconditions: REL-02a..REL-02d PASS, REL-02e DOCUMENTED (deferred, not tested), REL-02f PASS on rerun (build 10), build 10 smoke PASS, HAND-01 line 1 recorded.

## Build

| Item | Value |
|------|-------|
| Version | 1.1.0 |
| Build number | 10 |
| EAS build id | `70db8f09-6e6d-4d7c-b667-3fe8a65b5b2e` |
| Build commit | `d67a792` |
| ASC build status before submission | "Ready to Submit" (observed 2026-11-10 ~23:03 UTC, per 44-EVIDENCE.md REL-02; TestFlight shows "1.1.0 (10)") |

Build 9 (`89421600-c208-4dc1-ae12-c99f387d13d3`) is superseded (REL-02f FAIL) and is not submitted.

## Fields entered (1.1.0)

| Field | Value |
|-------|-------|
| What's New | "See every answer in a real Portuguese sentence with an English translation, and practise with new fill-in-the-blank questions." (matches `store/metadata/whats-new.txt`, pasted unchanged; developer declined changes) |
| Description | Whole description replaced with a plain-text rendering of `store/metadata/description.md` (1372 chars): no `##` markdown, uppercase headings, unwrapped paragraphs. "How it works" rewritten (D-01); one sentence added in "Also": "Example sentences and fill-in-the-blank questions need a connection." (also added to description.md). The live 1.0.1 text had literal `##` and hard line wraps. |
| Promotional text | Added (was empty), 161 chars: "New in 1.1: see every answer in a real Portuguese sentence with its English translation, and practise with fill-in-the-blank questions. Free, no ads, no account." Tracked in `store/metadata/promotional-text.txt` |
| Screenshots | iPhone with Dynamic Island (medium display) slot, order 01-setup.png, 02-quiz-locked.png (retaken), 03-results.png, 04-quiz-blank.png (new), all four recaptured on iPhone 17 Pro simulator, 1206x2622, no alpha. See deviation 1 |
| App Review Notes | Pasted verbatim from `store/metadata/review-notes.md` (3815 chars; shortened from 4310 after ASC reported the 4000 limit exceeded by 309). Frankfurt host x4, Oregon x0 |
| Attached build | 1.1.0 (10), EAS build id `70db8f09-6e6d-4d7c-b667-3fe8a65b5b2e` |
| Version release | Automatically release this version |
| Phased release | ON (7-day), confirmed after submit |
| Creative assets (header 21:9 3840x1646 / search results 3:2) | Left empty for 1.1.0 (optional, can be added later without a build) |
| TestFlight What to Test (build 10) | Filled (1075 chars) |
| Other listing fields | unchanged from 1.0.1 (subtitle, keywords, category, support/privacy URLs, App Privacy, age rating, pricing, App Review contact) |

Blockers at submit: none beyond the deviations below.

Deviations from the pre-planned entry:
1. Screenshots: the 1320x2868 files from 44-07 were rejected for the iPhone slot ("02-quiz-locked.png - File dimensions are invalid"; slot accepts 1206x2622 / 1179x2556). The 1.0.1 set showed as greyed "Using Existing Assets". All four were recaptured on iPhone 17 Pro (same 1.1.0 Release build, status bar 9:41, alpha stripped via sharp only) and uploaded in order 01-04.
2. Creative assets: new iOS 27 header/search-results fields left empty (optional). Developer reports the logo appears as an asset in the submission.
3. Description entered as plain text, with one added sentence (see Fields).
4. Promotional text added.
5. Review notes shortened to fit the 4000-char limit.
6. TestFlight What to Test filled for build 10.

## Status history (1.1.0 rows)

| Status (verbatim) | Observed (UTC) | Observed (local) | Note |
|-------------------|----------------|------------------|------|
| "Waiting for Review" | ~2026-11-12T14:12Z | ~14:12 WET | after Submit for Review; Submissions list: "iOS App 1.1.0 · 1.1.0 (10) · App Version · Waiting for Review". Earlier transitions (e.g. "Prepare for Submission") not observed. Grey placeholder icon in the list while waiting is not an error. |
| "In Review" | not observed | not observed | developer: went directly to distribution from their view |
| "Pending Developer Release" | not observed | not observed | not expected (automatic release) |
| "Ready for Distribution" | ~21:2x (approximate, developer-reported); confirmed 2026-11-12T22:26Z | ~21:2x WET (approximate) | developer confirmed status at ~22:26 WET; Apple's approval email received "an hour ago" relative to ~22:26. The public lookup currentVersionReleaseDate is 2026-11-12T20:29:26Z, earlier than the email estimate; both recorded, not reconciled |

Apple messages during review: none (no Resolution Center item).

## Live

Live date: 2026-11-12

Release: automatic, phased release ON (set ON at submission and confirmed after submit in 44-08). The Phased Release section was not visible to the developer on the version page after release, so the rollout state is not confirmed after release. "Pending Developer Release" did not occur.

Apple messages during review: none.

Public App Store lookup (checked 2026-11-12T22:26:35Z, cache-busted, `itunes.apple.com/lookup?bundleId=com.avram.aruh.lafa`):

| Storefront | version | currentVersionReleaseDate |
|------------|---------|---------------------------|
| US (default) | 1.1.0 | 2026-11-12T20:29:26Z |
| pt | 1.1.0 | 2026-11-12T20:29:26Z |

Phase 44 closes at Ready for Distribution; the 7-day phased rollout continues (D-14).

## Backend handoff (HAND-02)

| Item | Value |
|------|-------|
| Backend repo | `portuguese-verb-backend` (branch main) |
| Backend commit | `1ff94b5` (1ff94b534757d64aaf91bbab9a11fc66c018b382) |
| Commit date | 2026-11-12 |
| File | `docs/mobile-handoff.md` (single-file commit, bumps last_updated) |

> **Status 2026-11-10 (mobile):** Lafa 1.1.0 (build 10, EAS build 70db8f09-6e6d-4d7c-b667-3fe8a65b5b2e; the final build 10, not build 9) is verified on TestFlight (iPhone 14 Pro, iOS 27.0.1; smallest size via iPhone SE 3rd gen simulator, iOS 26.5). [full text in 44-EVIDENCE.md HAND-01]
>
> **Status 2026-11-12 (mobile):** Lafa 1.1.0 (build 10, EAS build 70db8f09-6e6d-4d7c-b667-3fe8a65b5b2e) is live on the App Store (Ready for Distribution 2026-11-12, released automatically, phased release set ON at submission, rollout state not visible in ASC). This closes the mobile side of v1.2.

Committed locally in portuguese-verb-backend; not pushed by this plan. Ahead count before: 2, after: 3.

## v1.1.0 result

| Requirement | Verdict | Section |
|-------------|---------|---------|
| REL-03 | PASS | "Fields entered (1.1.0)", "Status history", "Live" |
| REL-04 | PASS | "Backend handoff (HAND-02)" |

## Learnings for next submission

- ASC iOS 27 screenshot slot is "iPhone with Dynamic Island (medium display)": capture on iPhone 17 Pro simulator at 1206x2622, not Pro Max 1320x2868. Check the slot's "supported sizes" line first (contract updated in `store/screenshots/README.md`).
- The header/search-results creative-asset area is separate from screenshots (3840x1646 21:9 / 3:2); optional.
- Review notes limit is 4000 chars (ASC counts newlines): require `wc -m store/metadata/review-notes.md` <= ~3900 in pre-entry checks.
- ASC description is plain text: no markdown headings, unwrap lines before pasting.
- Promotional text (170 max) is editable any time without review; tracked in `store/metadata/promotional-text.txt`.
- `simctl` status bar override resets after reboot or days: re-apply right before capture; capture via `xcrun simctl io booted screenshot` (Cmd+S saves to Desktop); simulator captures carry alpha, strip with sharp `removeAlpha()`.
- The developer cannot easily copy `!` commands from chat: the assistant runs capture commands and puts ASC texts on the clipboard with `pbcopy`.
- Submissions list shows a grey placeholder icon while "Waiting for Review"; not an error.
