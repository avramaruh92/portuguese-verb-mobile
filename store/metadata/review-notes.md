Devices/OS tested before submission: iPhone 14 Pro (iOS 27.0.1), running the
1.1.0 build 10 submitted here. The smallest supported size was checked on the
iOS Simulator (iPhone SE 3rd generation, iOS 26.5, local Release build of the
same commit; simulator, not a physical device). Screenshots were captured on
the iOS Simulator (iPhone 17 Pro).

App description and target audience: Lafa is a verb-conjugation quiz app
for beginner (A1-A2) learners of European Portuguese who want focused,
repeatable conjugation drilling - it deliberately has no lessons,
vocabulary lists, or reading exercises. Most mainstream language apps
default to Brazilian Portuguese; Lafa covers European (Portugal)
Portuguese: 4 tenses (present indicative, preterite, imperfect, future),
6 subject pronouns, roughly 50 hand-verified verbs, with an option to
include or exclude irregular verbs.

No login by design. There is no account, no sign-up, no sign-in, and no
session anywhere in the app. No demo credentials are needed or can be
provided. Nothing in the app is gated, paywalled, or hidden behind any
unlock - every screen and every feature is reachable immediately from a
cold launch.

How to exercise the full app in under a minute: launch the app; on the
Setup screen select one or more tenses and a verb mode; tap Start; answer
the 10 questions (feedback and an example sentence appear after each
answer); reach the Results screen for the score.

New in 1.1.0: some of the 10 questions are fill-in-the-blank (choose the
verb form that completes a Portuguese sentence), and each answer shows an
example sentence with its English translation. The sentences come from the
same GET /content/verbs response, so they need the network. Offline, or if
that fetch fails, the app falls back to the standard multiple-choice quiz
with no sentences and no fill-in-the-blank questions.

External services used: the app calls exactly one backend, an API the
developer operates, hosted on Render (https://portuguese-verb-api-fra.onrender.com).
No third-party authentication, payment, analytics, advertising, tracking,
AI, or crash-reporting service is used anywhere in the app. The app makes
exactly three outbound calls, all to that one backend:

- GET https://portuguese-verb-api-fra.onrender.com/content/verbs - fired once
  at launch to fetch quiz content. Sends no body, no credentials, no
  identifiers. The host is on Render's free tier and may cold-start; if the
  fetch is slow, fails or times out, the app silently falls back to a
  bundled offline dataset and shows a small "using saved content"
  indicator, so the quiz never blocks.
- POST https://portuguese-verb-api-fra.onrender.com/feedback - fired only when
  the user taps "Report a problem" on a quiz question and submits. Sends
  message, verb, tense, subject, correctAnswer, selectedAnswer, appVersion,
  platform.
- POST https://portuguese-verb-api-fra.onrender.com/product-feedback - fired
  only when the user submits general product feedback. Sends category,
  message, screen, appVersion, platform.

No other network requests are made. No personal data or device identifier
is collected.

Regional differences: the app functions identically in every region/App
Store territory - there is no region-gated feature or content. One
intentional content note: Lafa teaches European Portuguese as spoken in
Portugal, not Brazilian Portuguese, so some conjugations (for example the
"vocês" form used in place of "vós") may look unfamiliar to a Brazilian
Portuguese speaker. This is a deliberate scope choice, not a regional bug.

Regulated industry / protected third-party material: not applicable. No
regulated industry, and no third-party or licensed material - the verb
dataset is original content, hand-authored and verified by the developer.

Contact: aruhicen@gmail.com
