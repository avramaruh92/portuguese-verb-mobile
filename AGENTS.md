# Lafa — Mobile app (`portuguese-verb-mobile`)

**Lafa** is an iOS-first Expo React Native app where beginner (A1-A2) learners
of European Portuguese practise verb conjugation in short 10-question quizzes.
It is live on the App Store. Quiz content comes from the backend
(`GET /content/verbs`, sibling repo `../portuguese-verb-backend`) with a silent
fallback to the bundled dataset, so a quiz always works offline. The app also
sends quiz-question feedback (`POST /feedback`) and product feedback
(`POST /product-feedback`). No login, no accounts.

## Stack

Expo SDK 57 (React Native 0.86, React 19) · TypeScript (strict,
`noUncheckedIndexedAccess`) · Expo Router · Zustand · Zod · Jest (`jest-expo`)
· EAS Build and Submit.
Check: `npm test`, `npm run typecheck`, `npm run lint`.

## Hard rules (always apply)

- Start file-changing work through a GSD command (`/gsd:quick`, `/gsd:debug`,
  `/gsd:execute-phase`) unless Avram says to bypass it.
- Never put Supabase credentials or a database connection in this app. Every
  backend call goes through the API.
- The API host lives only in `src/config/api.ts` (`API_BASE_URL`), guarded by
  `__tests__/api-host-guard.test.ts`.
- The backend owns the API contract: match
  `../portuguese-verb-backend/docs/ENDPOINTS.md`, never redefine it here.
- Fetching content must never block the quiz: on any failure, use the bundled
  dataset (`src/dataset/source.ts`).
- `app.json` `expo.slug` stays `portuguese-verb-mobile` (it must match the EAS
  project). Do not change it to `lafa`.
- `app.json` `ios.buildNumber` is ignored: EAS sets build numbers remotely. Do
  not bump it. A release bumps only `expo.version`.
- `eas build`, `eas submit` and `git push` need Avram's explicit OK.

## Where to go

| Task | Read |
|---|---|
| Current work, what's next | `.planning/STATE.md`, then `.planning/.continue-here.md` |
| Roadmap, milestones | `.planning/ROADMAP.md`, `.planning/MILESTONES.md` |
| Why something was built this way (slug, build number, …) | `.planning/PROJECT.md` (Key Decisions) |
| Backend contract | `../portuguese-verb-backend/docs/ENDPOINTS.md`, `../portuguese-verb-backend/docs/mobile-handoff.md` |
| Dependencies, build, Expo or EAS config | `.planning/codebase/STACK.md` |
| Writing or reviewing code | `.planning/codebase/CONVENTIONS.md` |
| Data flow, navigation, state | `.planning/codebase/ARCHITECTURE.md` |
| Where files live | `.planning/codebase/STRUCTURE.md` |
| Tests | `.planning/codebase/TESTING.md` |
| App Store release, review notes | `store/README.md`, `store/submission-log.md` ("Learnings for next submission") |

`docs/` is the public support/privacy site (GitHub Pages), not internal docs.

Cross-repo decisions and warnings are also in the `portuguese-verb-memory` MCP
(`get_decisions`, `get_cross_repo_warnings`): read them before changing anything
that touches the backend contract. Record new architecture decisions with
`save_decision`.
