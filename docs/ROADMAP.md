# Product roadmap and changelog

How the app improves from real use. Updated every Thursday after the weekly review.

## The loop

1. **Capture (every day).** The Feedback button on every screen saves a reason and note, tied to the lesson and phrase on screen. The app also logs, on the device only, what is practiced, rated blanked or effort, mic scores, lesson picks and words added. Code: `feedback.js`.
2. **Sync (automatic).** Signed in, the app uploads events and feedback to Supabase (project `korean-daily`, ref `jezjizupnfewaczejzcy`, Seoul region) and merges progress across devices. Code: `sync.js`. Offline or signed out, data waits on the device. "My notes" in the footer can copy a summary as a fallback.
3. **Review (Thursdays, about 9:40 Seoul).** Claude queries the week's `events` and `feedback` rows plus this file and posts a short report: what was hard, what feedback came in, and the 2 or 3 changes recommended next. Vincent picks what to build.
4. **Ship.** Each shipped change gets an entry at the top of `changelog.js` with the next version number. The app shows it as "What's new".

## Now (picked for the next version)

- _Picked at the next Thursday review._

## Backlog

Ordered by expected value. Source in brackets: [V] Vincent asked, [U] seen in usage, [P] product plan.

| Idea | Why | Source |
|---|---|---|
| Placement check for new users | Start each learner at the right level | [P] |
| Onboarding: interests, level, who you speak with | Builds each learner's recommended path | [P] |
| Native or recorded audio per line | Device voices vary in quality | [P] |
| Native iOS wrapper (Capacitor) | App Store, reliable mic, notifications | [P] |
| More categories: parenting and school, golf, baseball, movies | Personal-interest content | [V] |

## Decisions log

- 2026-12-10: First version sent feedback weekly through a GitHub issue. Replaced the same day (v1.5) by Supabase accounts and sync at Vincent's request.
- 2026-12-10: Backend is Supabase. Email sign-in (code or link), row-level security so each user sees only their own rows, progress merged per field so no device loses practice. Recordings stay on device. The same schema serves many users and a future iOS app (supabase-swift).
- Tables: `progress` (one JSON row per user), `events` (usage log), `feedback` (notes, with `status` for triage).

## Shipped

See `changelog.js` (shown in the app as "What's new"). v1.4 added this loop and v1.5 added sync (both 2026-12-10).
