# Product roadmap and changelog

How the app improves from real use. Updated every Thursday after the weekly review.

## The loop

1. **Capture (every day).** The Feedback button on every screen saves a reason and note, tied to the lesson and phrase on screen. The app also logs, on the device only, what is practiced, rated blanked or effort, mic scores, lesson picks and words added. Code: `feedback.js`.
2. **Send (Thursdays).** A banner in the app sends the week's notes and a usage summary as an issue in the private repo `vincekoo-bot/korean-daily-feedback` (label `weekly-report`, or `feedback` for one-off notes).
3. **Review (Thursdays, 10:00 Seoul).** Claude reads the week's issues plus this file and posts a short report: what was hard, what feedback came in, and the 2 or 3 changes recommended next. Vincent picks what to build.
4. **Ship.** Each shipped change gets an entry at the top of `changelog.js` with the next version number. The app shows it as "What's new".

## Now (picked for the next version)

- _Picked at the next Thursday review._

## Backlog

Ordered by expected value. Source in brackets: [V] Vincent asked, [U] seen in usage, [P] product plan.

| Idea | Why | Source |
|---|---|---|
| Accounts and progress sync | Progress and logs are per device today; needed for iPad plus computer and for other users | [P] |
| Send usage to a backend instead of a GitHub issue | Removes the manual Thursday send; needed once there are other users | [P] |
| Placement check for new users | Start each learner at the right level | [P] |
| Onboarding: interests, level, who you speak with | Builds each learner's recommended path | [P] |
| Native or recorded audio per line | Device voices vary in quality | [P] |
| Native iOS wrapper (Capacitor) | App Store, reliable mic, notifications | [P] |
| More categories: parenting and school, golf, baseball, movies | Personal-interest content | [V] |

## Decisions log

- 2026-12-10: Feedback and usage are stored on the device and sent weekly by the learner through a private GitHub issue. Chosen because the app has no backend yet. Tradeoff: a manual tap each week, and one device's data per send. The scalable replacement is the backend sync item above.

## Shipped

See `changelog.js` (shown in the app as "What's new"). v1.4 (2026-12-10) added this loop.
